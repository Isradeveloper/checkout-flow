terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "project" {
  description = "Project name used for resource naming."
  type        = string
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)."
  type        = string
}

variable "github_repo" {
  description = "GitHub owner/repo allowed to assume the role via OIDC (e.g. Isradeveloper/checkout-flow)."
  type        = string
}

variable "web_bucket_name" {
  description = "SPA bucket the web deploy syncs to."
  type        = string
}

variable "api_ecr_repository_name" {
  description = "ECR repository the API deploy pushes images to."
  type        = string
}

variable "ecs_cluster_arn" {
  description = "ECS cluster ARN the deploy rolls."
  type        = string
}

variable "ecs_service_arn" {
  description = "ECS service ARN the deploy rolls."
  type        = string
}

variable "ecs_execution_role_arn" {
  description = "ECS task execution role ARN (PassRole for RegisterTaskDefinition)."
  type        = string
}

variable "ecs_task_role_arn" {
  description = "ECS task role ARN (PassRole for RegisterTaskDefinition)."
  type        = string
}

locals {
  name = "${var.project}-${var.environment}"
}

# OIDC provider for GitHub Actions (created once per account; imported).
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

data "aws_iam_policy_document" "github_deploy_assume" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [data.aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    # Jobs with an `environment:` claim get sub "...:environment:<name>"
    # (with numeric owner/repo ids), which does NOT match "repo:<name>:*".
    condition {
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values = [
        "repo:${var.github_repo}:ref:refs/heads/main",
        "repo:${var.github_repo}:environment:Test",
        "repo:${var.github_repo}:workflow_dispatch",
      ]
    }
  }
}

resource "aws_iam_role" "github_deploy" {
  name               = "${local.name}-github-deploy"
  assume_role_policy = data.aws_iam_policy_document.github_deploy_assume.json
  description        = "GitHub Actions OIDC deploy for checkout-flow (S3 sync, CloudFront invalidation, ECR push, ECS roll)"

  tags = {
    Name = "${local.name}-github-deploy"
  }
}

# Least-privilege inline policy. Mirrors the live policy (imported, not
# recreated): S3 sync + CloudFront invalidation + ECR push + ECS describe/
# register/update with PassRole scoped to the ECS task roles.
resource "aws_iam_role_policy" "github_deploy" {
  name = "deploy-web"
  role = aws_iam_role.github_deploy.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "SyncWebBucket"
        Effect = "Allow"
        Action = [
          "s3:ListBucket",
          "s3:GetBucketLocation",
          "s3:PutObject",
          "s3:DeleteObject"
        ]
        Resource = [
          "arn:aws:s3:::${var.web_bucket_name}",
          "arn:aws:s3:::${var.web_bucket_name}/*"
        ]
      },
      {
        Sid      = "InvalidateCloudFront"
        Effect   = "Allow"
        Action   = ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"]
        Resource = "arn:aws:cloudfront::*:distribution/*"
      },
      {
        Sid    = "PushApiImageToECR"
        Effect = "Allow"
        Action = [
          "ecr:GetAuthorizationToken",
          "ecr:BatchCheckLayerAvailability",
          "ecr:CompleteLayerUpload",
          "ecr:InitiateLayerUpload",
          "ecr:PutImage",
          "ecr:UploadLayerPart",
          "ecr:BatchGetImage"
        ]
        Resource = "*"
      },
      {
        Sid    = "UpdateEcsApiService"
        Effect = "Allow"
        Action = [
          "ecs:DescribeServices",
          "ecs:UpdateService"
        ]
        Resource = [
          var.ecs_service_arn,
          var.ecs_cluster_arn
        ]
      },
      {
        Sid    = "DescribeAndRegisterTaskDefinition"
        Effect = "Allow"
        Action = [
          "ecs:DescribeTaskDefinition",
          "ecs:RegisterTaskDefinition"
        ]
        Resource = "*"
      },
      {
        Sid      = "PassEcsExecutionAndTaskRoles"
        Effect   = "Allow"
        Action   = "iam:PassRole"
        Resource = [var.ecs_execution_role_arn, var.ecs_task_role_arn]
        Condition = {
          StringEquals = {
            "iam:PassedToService" = ["ecs-tasks.amazonaws.com"]
          }
        }
      }
    ]
  })
}
