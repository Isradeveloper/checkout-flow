provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project
      Environment = var.environment
      ManagedBy   = "terraform"
      # No Component tag here: it varies per resource (frontend, api, db…)
      # and each module already sets its own Name/Component where needed.
    }
  }
}
