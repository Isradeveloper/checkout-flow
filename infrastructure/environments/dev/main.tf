module "frontend" {
  source = "../../modules/spa-frontend"

  project     = var.project
  environment = var.environment

  bucket_name = var.web_bucket_name

  custom_domain       = var.custom_domain
  acm_certificate_arn = var.acm_certificate_arn

  # Manual wiring: after `terraform apply` creates the API, copy its
  # hostname (terraform output api_service_url, scheme stripped) into
  # api_origin_domain and re-apply. Feeding the module output directly
  # breaks the frontend's count-based /api behavior at plan time.
  api_origin_domain              = var.api_origin_domain
  api_origin_protocol_policy     = var.api_origin_protocol_policy
  external_gateway_origin_domain = var.external_gateway_origin_domain
  external_gateway_origin_path   = var.external_gateway_origin_path

  # Cheapest edge footprint; raise only if you need Asia/Oceania latency.
  price_class = "PriceClass_100"
}

module "api" {
  source = "../../modules/api"

  project     = var.project
  environment = var.environment
  aws_region  = var.aws_region

  image_uri = var.api_image_uri

  db_min_capacity = var.db_min_capacity
  db_max_capacity = var.db_max_capacity

  # Swagger executes through the CloudFront /api proxy: the distribution
  # domain + /api (seeded into Secrets Manager; live value wins on re-apply).
  swagger_api_url = "https://${module.frontend.distribution_domain_name}/api"
}

# GitHub Actions deploy role (OIDC). Imported from the manually-created
# role, so applying converges the live policy instead of recreating it.
module "github_deploy" {
  source = "../../modules/github-deploy"

  project     = var.project
  environment = var.environment

  github_repo             = var.github_repo
  github_environment      = var.github_environment
  web_bucket_name         = var.web_bucket_name
  api_ecr_repository_name = module.api.ecr_repository_name
  ecs_cluster_arn         = module.api.ecs_cluster_arn
  ecs_service_arn         = module.api.ecs_service_arn
  ecs_execution_role_arn  = module.api.ecs_execution_role_arn
  ecs_task_role_arn       = module.api.ecs_task_role_arn
}
