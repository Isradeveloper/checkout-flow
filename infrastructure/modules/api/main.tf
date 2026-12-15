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
  name = "${var.project}-${var.environment}"
}

data "aws_caller_identity" "current" {}

data "aws_vpc" "selected" {
  id      = var.vpc_id != "" ? var.vpc_id : null
  default = var.vpc_id == ""
}

data "aws_subnets" "private" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.selected.id]
  }
}

# ---------------------------------------------------------------------------
# Secrets: database password (generated here) + ExternalGateway keys (stub values in
# code; real server-side keys are set in Secrets Manager from the console).
# ECS injects them at task startup. secret_string stays in ignore_changes
# on purpose so Terraform never overwrites the manually-set keys.
# ---------------------------------------------------------------------------
resource "random_password" "db" {
  length  = 32
  special = false
}

resource "aws_secretsmanager_secret" "api" {
  name                    = "${local.name}/api"
  description             = "Checkout Flow API runtime secrets (${var.environment})."
  recovery_window_in_days = 0

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-secrets"
  })
}

resource "aws_secretsmanager_secret_version" "api" {
  secret_id = aws_secretsmanager_secret.api.id
  secret_string = jsonencode({
    # sslmode=require matches the code template; the live secret uses
    # sslmode=disable (Prisma pg cannot verify Aurora's chain). This
    # resource is in ignore_changes below, so the live value wins.
    DATABASE_URL = "postgresql://${var.db_username}:${random_password.db.result}@${aws_rds_cluster.this.endpoint}:5432/${var.db_name}?schema=public&sslmode=require"
    # ExternalGateway (set real values from the AWS console after apply; stub until then).
    PAYMENT_GATEWAY        = "stub"
    EXTERNAL_GATEWAY_PRIVATE_KEY      = ""
    EXTERNAL_GATEWAY_INTEGRITY_SECRET = ""
    EXTERNAL_GATEWAY_EVENTS_SECRET    = ""
    EXTERNAL_GATEWAY_BASE_URL         = ""
    # Swagger public URL (proxy prefix included). Seeded from
    # var.swagger_api_url; the live value wins (ignore_changes below).
    SWAGGER_API_URL = var.swagger_api_url
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# ---------------------------------------------------------------------------
# Aurora PostgreSQL Serverless v2 (pauses to zero when idle)
# ---------------------------------------------------------------------------
resource "aws_db_subnet_group" "this" {
  name       = "${local.name}-db"
  subnet_ids = data.aws_subnets.private.ids

  tags = merge(var.extra_tags, {
    Name = "${local.name}-db-subnets"
  })
}

# The DB SG already exists (created for the App Runner draft). We keep the
# physical group and only swap its ingress rule to trust the ECS tasks SG,
# which avoids a delete/recreate cycle against the live RDS ENI.
# ignore_changes on description is NOT cosmetic: changing it forces
# replacement of the group (description is ForceNew), which would break
# the live Aurora ENIs and drop the out-of-band local-access rule.
resource "aws_security_group" "db" {
  name        = "${local.name}-db"
  description = "Aurora PostgreSQL - App Runner connector only"
  vpc_id      = data.aws_vpc.selected.id

  lifecycle {
    ignore_changes = [description]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-db-sg"
  })
}

resource "aws_vpc_security_group_ingress_rule" "db_from_tasks" {
  security_group_id            = aws_security_group.db.id
  description                  = "PostgreSQL from the ECS tasks"
  from_port                    = 5432
  to_port                      = 5432
  ip_protocol                  = "tcp"
  referenced_security_group_id = aws_security_group.tasks.id
}

resource "aws_rds_cluster" "this" {
  cluster_identifier      = "${local.name}-db"
  engine                  = "aurora-postgresql"
  engine_mode             = "provisioned"
  engine_version          = "16.13"
  database_name           = var.db_name
  master_username         = var.db_username
  master_password         = random_password.db.result
  db_subnet_group_name    = aws_db_subnet_group.this.name
  vpc_security_group_ids  = [aws_security_group.db.id]
  skip_final_snapshot     = true
  deletion_protection     = false
  backup_retention_period = 1
  storage_encrypted       = true

  serverlessv2_scaling_configuration {
    min_capacity = var.db_min_capacity
    max_capacity = var.db_max_capacity
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-db"
  })
}

resource "aws_rds_cluster_instance" "this" {
  identifier          = "${local.name}-db-1"
  cluster_identifier  = aws_rds_cluster.this.id
  instance_class      = "db.serverless"
  engine              = aws_rds_cluster.this.engine
  engine_version      = aws_rds_cluster.this.engine_version
  publicly_accessible = true

  tags = merge(var.extra_tags, {
    Name = "${local.name}-db-1"
  })
}

# ---------------------------------------------------------------------------
# ECR repository (the deploy workflow pushes images here)
# ---------------------------------------------------------------------------
resource "aws_ecr_repository" "api" {
  name                 = "${local.name}/api"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "AES256"
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-ecr"
  })
}

# ---------------------------------------------------------------------------
# IAM: task execution role (pull image + read secrets) and task role
# ---------------------------------------------------------------------------
data "aws_iam_policy_document" "ecs_tasks_assume" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "task_execution" {
  name               = "${local.name}-ecs-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume.json

  tags = merge(var.extra_tags, {
    Name = "${local.name}-ecs-execution"
  })
}

resource "aws_iam_role_policy_attachment" "task_execution" {
  role       = aws_iam_role.task_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "task_execution_secrets" {
  name = "read-api-secrets"
  role = aws_iam_role.task_execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["secretsmanager:GetSecretValue"]
      Resource = [aws_secretsmanager_secret.api.arn]
    }]
  })
}

resource "aws_iam_role" "task" {
  name               = "${local.name}-ecs-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_tasks_assume.json

  tags = merge(var.extra_tags, {
    Name = "${local.name}-ecs-task"
  })
}

# ---------------------------------------------------------------------------
# Networking: ALB (public) -> ECS tasks (private SG) -> Aurora
# ---------------------------------------------------------------------------
resource "aws_security_group" "alb" {
  name        = "${local.name}-alb"
  description = "Public ALB for the API"
  vpc_id      = data.aws_vpc.selected.id

  ingress {
    description = "HTTP from anywhere (CloudFront will be the only caller in prod)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-alb-sg"
  })
}

resource "aws_security_group" "tasks" {
  name        = "${local.name}-ecs-tasks"
  description = "ECS Fargate tasks for the API"
  vpc_id      = data.aws_vpc.selected.id

  ingress {
    description     = "API traffic from the ALB"
    from_port       = var.port
    to_port         = var.port
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    description = "ECR, Secrets Manager, databases and the internet"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-tasks-sg"
  })
}

resource "aws_lb" "api" {
  name               = "${local.name}-api"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = data.aws_subnets.private.ids

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-alb"
  })
}

resource "aws_lb_target_group" "api" {
  name        = "${local.name}-api-tg"
  port        = var.port
  protocol    = "HTTP"
  vpc_id      = data.aws_vpc.selected.id
  target_type = "ip"

  health_check {
    healthy_threshold   = 2
    unhealthy_threshold = 3
    interval            = 30
    timeout             = 5
    path                = var.health_check_path
    matcher             = "200"
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-tg"
  })
}

resource "aws_lb_listener" "api" {
  load_balancer_arn = aws_lb.api.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api.arn
  }
}

# ---------------------------------------------------------------------------
# ECS cluster, task definition and service (Fargate)
# ---------------------------------------------------------------------------
resource "aws_ecs_cluster" "this" {
  name = "${local.name}-api"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-cluster"
  })
}

resource "aws_cloudwatch_log_group" "api" {
  name              = "/ecs/${local.name}-api"
  retention_in_days = 14

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-logs"
  })
}

resource "aws_ecs_task_definition" "api" {
  family                   = "${local.name}-api"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = tostring(var.cpu)
  memory                   = tostring(var.memory)
  execution_role_arn       = aws_iam_role.task_execution.arn
  task_role_arn            = aws_iam_role.task.arn

  container_definitions = jsonencode([
    {
      name      = "api"
      image     = var.image_uri
      essential = true
      portMappings = [
        { containerPort = var.port, hostPort = var.port, protocol = "tcp" }
      ]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = tostring(var.port) },
      ]
      secrets = [
        for key in ["DATABASE_URL", "PAYMENT_GATEWAY", "EXTERNAL_GATEWAY_PRIVATE_KEY", "EXTERNAL_GATEWAY_INTEGRITY_SECRET", "EXTERNAL_GATEWAY_EVENTS_SECRET", "EXTERNAL_GATEWAY_BASE_URL", "SWAGGER_API_URL"] : {
          name      = key
          valueFrom = "${aws_secretsmanager_secret.api.arn}:${key}::"
        }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.api.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "api"
        }
      }
    }
  ])

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-task"
  })
}

resource "aws_ecs_service" "api" {
  name            = "${local.name}-api"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = var.desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = data.aws_subnets.private.ids
    security_groups  = [aws_security_group.tasks.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = var.port
  }

  depends_on = [aws_lb_listener.api]

  tags = merge(var.extra_tags, {
    Name = "${local.name}-api-service"
  })
}
