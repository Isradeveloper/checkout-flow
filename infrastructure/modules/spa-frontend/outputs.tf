output "bucket_name" {
  description = "S3 bucket holding the built SPA. Upload apps/web/dist here."
  value       = aws_s3_bucket.site.bucket
}

output "bucket_arn" {
  description = "ARN of the SPA bucket."
  value       = aws_s3_bucket.site.arn
}

output "distribution_id" {
  description = "CloudFront distribution ID (for invalidations)."
  value       = aws_cloudfront_distribution.this.id
}

output "distribution_arn" {
  description = "ARN of the CloudFront distribution."
  value       = aws_cloudfront_distribution.this.arn
}

output "distribution_domain_name" {
  description = "CloudFront domain (*.cloudfront.net) or custom alias domain."
  value       = aws_cloudfront_distribution.this.domain_name
}

output "hosted_zone_id" {
  description = "Route53 hosted zone ID for CloudFront (use for an Alias A/AAAA record)."
  value       = aws_cloudfront_distribution.this.hosted_zone_id
}
