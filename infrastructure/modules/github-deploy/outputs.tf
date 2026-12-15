output "role_arn" {
  description = "ARN to set as the AWS_DEPLOY_ROLE_ARN repo variable."
  value       = aws_iam_role.github_deploy.arn
}

output "role_name" {
  description = "GitHub Actions deploy role name."
  value       = aws_iam_role.github_deploy.name
}
