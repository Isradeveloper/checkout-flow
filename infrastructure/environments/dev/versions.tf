terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.9"
    }
  }

  # Partial S3 backend: bucket/key/region live in backend.hcl (git-ignored).
  #   terraform init -backend-config=backend.hcl
  # State is encrypted at rest and locked via S3 native lockfiles.
  backend "s3" {}
}
