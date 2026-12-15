output "web_bucket_name" {
  description = "S3 bucket to sync apps/web/dist into."
  value       = module.frontend.bucket_name
}

output "cloudfront_distribution_id" {
  description = "Distribution ID for invalidations after each deploy."
  value       = module.frontend.distribution_id
}

output "cloudfront_domain_name" {
  description = "Public URL of the SPA (*.cloudfront.net or custom domain)."
  value       = module.frontend.distribution_domain_name
}

output "api_service_url" {
  description = "ECS/ALB URL of the API."
  value       = module.api.service_url
}

output "api_service_host" {
  description = "ALB hostname for CloudFront api_origin_domain."
  value       = module.api.service_host
}

output "api_ecr_repository_url" {
  description = "ECR repository URL — set the repo variable API_ECR_REPOSITORY to this."
  value       = module.api.ecr_repository_url
}
