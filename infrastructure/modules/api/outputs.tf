output "service_url" {
  description = "Public ALB URL of the API (http://…). Strip the scheme for api_origin_domain."
  value       = "http://${aws_lb.api.dns_name}"
}

output "service_host" {
  description = "ALB hostname only (for CloudFront api_origin_domain)."
  value       = aws_lb.api.dns_name
}

output "ecr_repository_url" {
  description = "ECR repository URL — the deploy workflow pushes api images here."
  value       = aws_ecr_repository.api.repository_url
}

output "ecs_cluster_name" {
  description = "ECS cluster name."
  value       = aws_ecs_cluster.this.name
}

output "ecs_service_name" {
  description = "ECS service name."
  value       = aws_ecs_service.api.name
}

output "cluster_endpoint" {
  description = "Aurora cluster writer endpoint (host only, no credentials)."
  value       = aws_rds_cluster.this.endpoint
}

output "secret_arn" {
  description = "Secrets Manager ARN holding DATABASE_URL, ExternalGateway keys and SWAGGER_API_URL."
  value       = aws_secretsmanager_secret.api.arn
}

output "ecr_repository_name" {
  description = "ECR repository name (checkout-flow-dev/api) for the deploy role policy."
  value       = aws_ecr_repository.api.name
}

output "ecs_cluster_arn" {
  description = "ECS cluster ARN for the deploy role policy."
  value       = aws_ecs_cluster.this.arn
}

output "ecs_service_arn" {
  description = "ECS service ARN for the deploy role policy."
  value       = "arn:aws:ecs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:service/${aws_ecs_cluster.this.name}/${aws_ecs_service.api.name}"
}

output "ecs_execution_role_arn" {
  description = "ECS task execution role ARN (PassRole target for the deploy role)."
  value       = aws_iam_role.task_execution.arn
}

output "ecs_task_role_arn" {
  description = "ECS task role ARN (PassRole target for the deploy role)."
  value       = aws_iam_role.task.arn
}
