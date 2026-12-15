variable "project" {
  description = "Project name used for resource naming and tags."
  type        = string
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)."
  type        = string
}

variable "aws_region" {
  description = "AWS region where the API and database live."
  type        = string
  default     = "us-east-2"
}

variable "image_uri" {
  description = "ECR image URI for the API container (repository:tag). The deploy workflow pushes new tags here; the ECS service rolls them out."
  type        = string
}

variable "db_name" {
  description = "PostgreSQL database name inside the Aurora cluster."
  type        = string
  default     = "checkout_flow"
}

variable "db_username" {
  description = "PostgreSQL master username. The password is generated and stored in Secrets Manager."
  type        = string
  default     = "checkout_admin"
}

variable "db_min_capacity" {
  description = "Aurora Serverless v2 minimum capacity (ACU). 0.5 is the cheapest; the cluster pauses to zero when idle."
  type        = number
  default     = 0.5
}

variable "db_max_capacity" {
  description = "Aurora Serverless v2 maximum capacity (ACU)."
  type        = number
  default     = 4
}

variable "vpc_id" {
  description = "VPC where Aurora and the ECS/ALB stack live. When empty, the default VPC is used."
  type        = string
  default     = ""
}

variable "extra_tags" {
  description = "Additional tags merged onto every resource."
  type        = map(string)
  default     = {}
}

variable "port" {
  description = "Port the Nest app listens on inside the container (PORT env; ALB target group)."
  type        = number
  default     = 3000
}

variable "cpu" {
  description = "ECS Fargate task CPU units (256 = 0.25 vCPU)."
  type        = number
  default     = 256

  validation {
    condition     = contains([256, 512, 1024, 2048, 4096], var.cpu)
    error_message = "cpu must be one of 256, 512, 1024, 2048, 4096."
  }
}

variable "memory" {
  description = "ECS Fargate task memory (MiB). Must be a valid combination for the chosen CPU."
  type        = number
  default     = 512

  validation {
    condition     = var.memory >= 512 && var.memory <= 16384
    error_message = "memory must be between 512 and 16384 MiB."
  }
}

variable "desired_count" {
  description = "Number of ECS tasks to keep running."
  type        = number
  default     = 1
}

variable "health_check_path" {
  description = "HTTP path the ALB uses to health-check the API tasks."
  type        = string
  default     = "/health"
}

variable "swagger_api_url" {
  description = "Public base URL the Swagger UI executes against (OpenAPI servers), proxy prefix included (e.g. https://<cloudfront-domain>/api). Seeded into Secrets Manager as SWAGGER_API_URL; empty falls back to http://localhost:3000 in-app."
  type        = string
  default     = ""
}
