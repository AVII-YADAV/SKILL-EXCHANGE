output "database_endpoint" {
  description = "The connection endpoint for the RDS instance"
  value       = aws_db_instance.postgres.endpoint
}

output "database_name" {
  description = "The name of the database"
  value       = aws_db_instance.postgres.db_name
}

output "s3_bucket_name" {
  description = "The name of the S3 bucket"
  value       = aws_s3_bucket.main.bucket
}

output "s3_access_key_id" {
  description = "The access key ID for S3 access"
  value       = aws_iam_access_key.s3_user.id
  sensitive   = true
}

output "s3_secret_access_key" {
  description = "The secret access key for S3 access"
  value       = aws_iam_access_key.s3_user.secret
  sensitive   = true
}
