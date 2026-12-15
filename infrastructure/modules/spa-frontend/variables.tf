variable "project" {
  description = "Project name used for resource naming and tags."
  type        = string
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)."
  type        = string
}

variable "bucket_name" {
  description = "Globally unique S3 bucket name for the built SPA assets."
  type        = string
}

variable "custom_domain" {
  description = "Optional custom domain (alias) for the distribution. Empty = *.cloudfront.net only."
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "ACM certificate ARN (must be in us-east-1) when custom_domain is set. Empty = CloudFront default certificate."
  type        = string
  default     = ""
}

variable "api_origin_domain" {
  description = "API origin hostname for the /api/* behavior (no scheme, no port). Empty disables the /api/* behavior."
  type        = string
  default     = ""
}

variable "api_origin_protocol_policy" {
  description = "Protocol policy for the /api/* origin: http-only (plain-HTTP origins like an ALB), https-only or match-viewer."
  type        = string
  default     = "https-only"

  validation {
    condition     = contains(["http-only", "https-only", "match-viewer"], var.api_origin_protocol_policy)
    error_message = "api_origin_protocol_policy must be http-only, https-only or match-viewer."
  }
}

variable "external_gateway_origin_domain" {
  description = "ExternalGateway API origin hostname for the /external-gateway-api/* behavior (required, no default: set it in terraform.tfvars — UAT host for staging keys, production host for prod keys). Empty disables the behavior and the front must use VITE_EXTERNAL_GATEWAY_BASE_URL instead."
  type        = string
}

variable "external_gateway_origin_path" {
  description = "Path prefix prepended to /external-gateway-api/* requests (required, no default: \"/v1\" on the UAT host, \"\" on the production host)."
  type        = string
}

variable "price_class" {
  description = "CloudFront price class. PriceClass_100 (US/Canada/Europe/Mexico) is the cheapest; use PriceClass_All only if latency there matters."
  type        = string
  default     = "PriceClass_100"

  validation {
    condition     = contains(["PriceClass_100", "PriceClass_200", "PriceClass_All"], var.price_class)
    error_message = "price_class must be PriceClass_100, PriceClass_200 or PriceClass_All."
  }
}

variable "origin_read_timeout" {
  description = "CloudFront OriginReadTimeout in seconds (how long CloudFront waits for the API origin to send a response before returning 504). Valid range 1-60 by default, up to 180 with a Service Quotas increase. 60 avoids spurious timeouts when Aurora wakes from pause on the first request after idle."
  type        = number
  default     = 60

  validation {
    condition     = var.origin_read_timeout >= 1 && var.origin_read_timeout <= 60
    error_message = "origin_read_timeout must be between 1 and 60 seconds (raise the CloudFront OriginReadTimeout quota to go beyond 60, up to 180)."
  }
}

variable "origin_connection_timeout" {
  description = "CloudFront connection timeout in seconds (how long to establish a TCP/TLS connection to the API origin). Valid range 1-10."
  type        = number
  default     = 10

  validation {
    condition     = var.origin_connection_timeout >= 1 && var.origin_connection_timeout <= 10
    error_message = "origin_connection_timeout must be between 1 and 10 seconds."
  }
}

variable "log_bucket_name" {
  description = "Optional S3 bucket (with ACL enabled) for CloudFront standard logs. Empty disables access logging."
  type        = string
  default     = ""
}

variable "extra_tags" {
  description = "Additional tags merged onto every resource."
  type        = map(string)
  default     = {}
}
