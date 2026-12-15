variable "project" {
  description = "Project name used for resource naming and tags."
  type        = string
  default     = "checkout-flow"
}

variable "environment" {
  description = "Deployment environment."
  type        = string
  default     = "dev"
}

variable "aws_region" {
  description = "AWS region for S3. CloudFront is global; its ACM certificate (if any) must also live here."
  type        = string
  default     = "us-east-2"
}

variable "web_bucket_name" {
  description = "Globally unique S3 bucket name for the Vue SPA build (apps/web/dist)."
  type        = string
  default     = "checkout-flow-dev-web"
}

variable "api_origin_domain" {
  description = "API hostname for CloudFront /api/* (e.g. api.example.com). Empty disables the behavior until the API is deployed."
  type        = string
  default     = ""
}

variable "api_origin_protocol_policy" {
  description = "Protocol policy for the /api/* origin (http-only for the HTTP ALB)."
  type        = string
  default     = "http-only"
}

variable "api_image_uri" {
  description = "ECR image URI for the API (repository:tag). Required: the API module is always created (no count toggle, so an incomplete tfvars can never plan a destroy of the stack)."
  type        = string
}

variable "external_gateway_origin_domain" {
  description = "ExternalGateway API hostname for CloudFront /external-gateway-api/* (required, no default: set it in terraform.tfvars)."
  type        = string
}

variable "external_gateway_origin_path" {
  description = "Path prefix for the ExternalGateway origin (required, no default: \"/v1\" on UAT, \"\" on production)."
  type        = string
}

variable "custom_domain" {
  description = "Optional custom domain alias. Empty = *.cloudfront.net."
  type        = string
  default     = ""
}

variable "github_repo" {
  description = "GitHub owner/repo allowed to assume the deploy role via OIDC."
  type        = string
  default     = "Isradeveloper/checkout-flow"
}

variable "github_environment" {
  description = "GitHub Actions environment of the deploy jobs (matches `environment:` in the workflows)."
  type        = string
  default     = "Test"
}

variable "db_min_capacity" {
  description = "Aurora Serverless v2 minimum capacity (ACU) for the API database. 0.5 pauses to zero when idle (cheapest; ~$44/month floor) so the free-tier credit lasts while the demo stays open. Raise to 2 only during live evaluation sessions."
  type        = number
  default     = 0.5
}

variable "db_max_capacity" {
  description = "Aurora Serverless v2 maximum capacity (ACU) for the API database."
  type        = number
  default     = 4
}

variable "acm_certificate_arn" {
  description = "ACM certificate ARN in us-east-1 when custom_domain is set."
  type        = string
  default     = ""
}
