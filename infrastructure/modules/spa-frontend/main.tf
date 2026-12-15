terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

locals {
  name                 = "${var.project}-${var.environment}"
  has_api              = var.api_origin_domain != ""
  has_external_gateway = var.external_gateway_origin_domain != ""
  has_domain           = var.custom_domain != ""
}

# ---------------------------------------------------------------------------
# S3 origin (private: only CloudFront can read it, via OAC)
# ---------------------------------------------------------------------------
resource "aws_s3_bucket" "site" {
  bucket = var.bucket_name

  tags = merge(var.extra_tags, {
    Name = "${local.name}-web"
  })
}

resource "aws_s3_bucket_versioning" "site" {
  bucket = aws_s3_bucket.site.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket = aws_s3_bucket.site.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

data "aws_iam_policy_document" "site" {
  statement {
    sid     = "AllowCloudFrontServicePrincipalRead"
    effect  = "Allow"
    actions = ["s3:GetObject"]

    resources = ["${aws_s3_bucket.site.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.this.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id
  policy = data.aws_iam_policy_document.site.json
}

# ---------------------------------------------------------------------------
# CloudFront Origin Access Control (signs every request to S3)
# ---------------------------------------------------------------------------
resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${local.name}-oac"
  description                       = "OAC for ${local.name} SPA bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# ---------------------------------------------------------------------------
# CloudFront Functions: strip the /api and /external-gateway-api prefixes before the
# request reaches the origin (mirrors the Vite dev proxy rewrite).
# ---------------------------------------------------------------------------
resource "aws_cloudfront_function" "strip_api_prefix" {
  count   = local.has_api ? 1 : 0
  name    = "${local.name}-strip-api-prefix"
  runtime = "cloudfront-js-1.0"
  comment = "Strip /api prefix so the Nest API (no global prefix) receives /products etc."
  publish = true
  code    = file("${path.module}/functions/strip-api-prefix.js")
}

resource "aws_cloudfront_function" "strip_external_gateway_prefix" {
  count   = local.has_external_gateway ? 1 : 0
  name    = "${local.name}-strip-external-gateway-prefix"
  runtime = "cloudfront-js-1.0"
  comment = "Strip /external-gateway-api prefix so ExternalGateway receives /tokens/cards etc."
  publish = true
  code    = file("${path.module}/functions/strip-external-gateway-prefix.js")
}

resource "aws_cloudfront_function" "spa_fallback" {
  name    = "${local.name}-spa-fallback"
  runtime = "cloudfront-js-1.0"
  comment = "SPA fallback scoped to the default behavior: rewrite extension-less client routes to /index.html."
  publish = true
  code    = file("${path.module}/functions/spa-fallback.js")
}

# ---------------------------------------------------------------------------
# CloudFront cache policies
# ---------------------------------------------------------------------------
resource "aws_cloudfront_cache_policy" "static_assets" {
  name        = "${local.name}-static-assets"
  comment     = "Hashed Vite assets are immutable; cached for a year."
  min_ttl     = 1
  default_ttl = 31536000
  max_ttl     = 31536000

  parameters_in_cache_key_and_forwarded_to_origin {
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
    cookies_config {
      cookie_behavior = "none"
    }
    enable_accept_encoding_brotli = true
    enable_accept_encoding_gzip   = true
  }
}

resource "aws_cloudfront_cache_policy" "no_cache" {
  name        = "${local.name}-no-cache"
  comment     = "index.html and API responses must never be cached at the edge."
  min_ttl     = 0
  default_ttl = 0
  max_ttl     = 0

  # With caching disabled (all TTLs = 0) CloudFront rejects allow-listed
  # query strings/cookies ("CookieBehavior is invalid for policy with
  # caching disabled"), so every behavior must stay "none". Nothing is
  # cached or forwarded anyway — the zero TTLs are what bypass the cache,
  # and the origins read the query string/cookies from the request itself.
  parameters_in_cache_key_and_forwarded_to_origin {
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
    cookies_config {
      cookie_behavior = "none"
    }
    # Accept-Encoding negotiation is also invalid with caching disabled.
    enable_accept_encoding_brotli = false
    enable_accept_encoding_gzip   = false
  }
}

# Origin request policy for /external-gateway-api/*: the cache policy above keeps
# everything out of the cache key (headers "none", required when caching is
# disabled), so without this the viewer headers never reach ExternalGateway either.
# Authorization always passed; custom auth headers (x-merchant-public-key)
# were dropped -> ExternalGateway answered 400 "header is required". This whitelist
# forwards only what ExternalGateway needs; the cache key stays header-free.
resource "aws_cloudfront_origin_request_policy" "external_gateway_headers" {
  name    = "${local.name}-external-gateway-headers"
  comment = "Forward ExternalGateway auth headers (Authorization, x-merchant-public-key) + content headers to origin; cache key stays none."

  headers_config {
    header_behavior = "whitelist"
    headers {
      items = ["Authorization", "X-Merchant-Public-Key", "Content-Type", "Accept", "Origin"]
    }
  }

  cookies_config {
    cookie_behavior = "none"
  }

  query_strings_config {
    query_string_behavior = "all"
  }
}

# Same idea for /api/*: without this, CloudFront drops custom headers
# (Idempotency-Key) before the ALB and the API answers 400
# "Idempotency-Key header is required" even when the browser sent it.
resource "aws_cloudfront_origin_request_policy" "api_headers" {
  name    = "${local.name}-api-headers"
  comment = "Forward API headers (Idempotency-Key, Authorization, content headers) to origin; cache key stays none."

  headers_config {
    header_behavior = "whitelist"
    headers {
      items = ["Idempotency-Key", "Authorization", "Content-Type", "Accept", "Origin"]
    }
  }

  cookies_config {
    cookie_behavior = "none"
  }

  query_strings_config {
    query_string_behavior = "all"
  }
}

# ---------------------------------------------------------------------------
# Distribution
# ---------------------------------------------------------------------------
resource "aws_cloudfront_distribution" "this" {
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"
  comment             = "${local.name} Vue SPA"
  aliases             = local.has_domain ? [var.custom_domain] : []

  price_class = var.price_class

  # NOTE: no global custom_error_response 403/404 -> index.html. Those are
  # distribution-wide and were masking real API/ExternalGateway errors (e.g. a ExternalGateway
  # 403 became a 200 HTML page). The SPA fallback lives in the default
  # behavior as a viewer-request CloudFront Function instead (below).

  origin {
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_id                = "s3-site"
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  dynamic "origin" {
    for_each = local.has_api ? [var.api_origin_domain] : []
    content {
      domain_name = origin.value
      origin_id   = "api"

      # connection_timeout lives on the origin block in provider v5.
      connection_timeout = var.origin_connection_timeout

      custom_origin_config {
        http_port              = 80
        https_port             = 443
        origin_protocol_policy = var.api_origin_protocol_policy
        origin_ssl_protocols   = ["TLSv1.2"]
        origin_read_timeout    = var.origin_read_timeout
        # origin_keepalive_timeout defaults to 5s.
      }
    }
  }

  dynamic "origin" {
    for_each = local.has_external_gateway ? [var.external_gateway_origin_domain] : []
    content {
      domain_name = origin.value
      origin_id   = "external-gateway-api"
      origin_path = var.external_gateway_origin_path

      connection_timeout = var.origin_connection_timeout

      custom_origin_config {
        http_port              = 80
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
        origin_read_timeout    = var.origin_read_timeout
      }
    }
  }

  # Hashed JS/CSS under /assets/: immutable, long TTL.
  ordered_cache_behavior {
    path_pattern           = "/assets/*"
    target_origin_id       = "s3-site"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD", "OPTIONS"]
    compress               = true

    cache_policy_id            = aws_cloudfront_cache_policy.static_assets.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  # index.html (and every client route): never cache, so a new deploy is
  # picked up immediately. The spa-fallback function rewrites extension-less
  # client routes (deep links) to /index.html; /api/* and /external-gateway-api/* have
  # their own behaviors and never run it, so their errors surface as-is.
  default_cache_behavior {
    target_origin_id       = "s3-site"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD", "OPTIONS"]
    compress               = true

    cache_policy_id            = aws_cloudfront_cache_policy.no_cache.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.spa_fallback.arn
    }
  }

  # /api/* -> Nest API (controllers have no global prefix: /products, /orders…)
  dynamic "ordered_cache_behavior" {
    for_each = local.has_api ? [1] : []
    content {
      path_pattern           = "/api/*"
      target_origin_id       = "api"
      viewer_protocol_policy = "redirect-to-https"
      allowed_methods        = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
      cached_methods         = ["GET", "HEAD"]
      compress               = true

      cache_policy_id          = aws_cloudfront_cache_policy.no_cache.id
      origin_request_policy_id = aws_cloudfront_origin_request_policy.api_headers.id

      function_association {
        event_type   = "viewer-request"
        function_arn = aws_cloudfront_function.strip_api_prefix[0].arn
      }
    }
  }

  # /external-gateway-api/* -> ExternalGateway (browser tokenization). Never cache: card payloads.
  dynamic "ordered_cache_behavior" {
    for_each = local.has_external_gateway ? [1] : []
    content {
      path_pattern           = "/external-gateway-api/*"
      target_origin_id       = "external-gateway-api"
      viewer_protocol_policy = "redirect-to-https"
      allowed_methods        = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
      cached_methods         = ["GET", "HEAD"]
      compress               = true

      cache_policy_id          = aws_cloudfront_cache_policy.no_cache.id
      origin_request_policy_id = aws_cloudfront_origin_request_policy.external_gateway_headers.id

      function_association {
        event_type   = "viewer-request"
        function_arn = aws_cloudfront_function.strip_external_gateway_prefix[0].arn
      }
    }
  }

  # Viewer certificate: custom domain + ACM (us-east-1) or CloudFront default.
  viewer_certificate {
    cloudfront_default_certificate = !local.has_domain
    acm_certificate_arn            = local.has_domain ? var.acm_certificate_arn : null
    ssl_support_method             = local.has_domain ? "sni-only" : null
    minimum_protocol_version       = local.has_domain ? "TLSv1.2_2021" : null
  }

  dynamic "logging_config" {
    for_each = var.log_bucket_name != "" ? [var.log_bucket_name] : []
    content {
      include_cookies = false
      bucket          = logging_config.value
      prefix          = "${local.name}/"
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-web"
  })

  # Ordered behaviors are matched in declaration order; keep the /api and
  # /external-gateway-api behaviors ahead of the default behavior on every update.
  # Managed by Terraform (no ignore_changes): the /api/*, /external-gateway-api/* and
  # /assets/* behaviors must be applied by `terraform apply`, otherwise
  # manual CloudFront updates drift and get reverted silently.
}

resource "aws_cloudfront_response_headers_policy" "security" {
  name    = "${local.name}-security-headers"
  comment = "Baseline hardening headers for the checkout SPA."

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      preload                    = true
      override                   = true
    }

    content_type_options {
      override = true
    }

    frame_options {
      frame_option = "DENY"
      override     = true
    }

    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }

    xss_protection {
      protection = true
      mode_block = true
      override   = true
    }
  }
}
