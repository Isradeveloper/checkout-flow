# GitHub Actions deploy role (OIDC) — managed by Terraform

Least-privilege IAM role for `.github/workflows/deploy-web.yml` and
`deploy-api.yml`. It can sync the web bucket, invalidate CloudFront, push
to ECR and roll the ECS service — nothing else. Auth is OIDC (short-lived),
no access keys stored in GitHub.

The role and its inline `deploy-web` policy live in
[`main.tf`](main.tf) and are imported into state from the environment that
instantiates the module (`environments/dev`). See the module source for the
exact statements.

## One-time setup

1. **OIDC provider** (AWS console → IAM → Identity providers), create once
   per account:
   - Provider URL: `https://token.actions.githubusercontent.com`
   - Audience: `sts.amazonaws.com`

   The module reads it as a data source; if it does not exist yet, create
   `aws_iam_openid_connect_provider` for it first.

2. **Instantiate the module** from your environment (see
   `environments/dev/main.tf`), passing bucket/ECS ARNs. First apply
   imports the pre-existing role:

   ```bash
   terraform import 'module.github_deploy.aws_iam_role.github_deploy' <role-name>
   terraform import 'module.github_deploy.aws_iam_role_policy.github_deploy' '<role-name>:deploy-web'
   terraform apply
   ```

   The trust policy is scoped to `repo:<owner/repo>:*` via
   `token.actions.githubusercontent.com:sub` plus `aud = sts.amazonaws.com`.

3. **Repo variables** (Settings → Secrets and variables → Actions → Variables),
   from `terraform output`:

   | Variable | Value |
   |---|---|
   | `AWS_DEPLOY_ROLE_ARN` | output `github_deploy_role_arn` |
   | `WEB_BUCKET` | output `web_bucket_name` |
   | `CF_DISTRIBUTION_ID` | output `cloudfront_distribution_id` |
   | `API_ECR_REPOSITORY` | `checkout-flow-dev/api` (from `api_ecr_repository_url`) |
   | `ECS_CLUSTER` / `ECS_SERVICE` | `checkout-flow-dev-api` |
   | `VITE_EXTERNAL_GATEWAY_PUBLIC_KEY` | _(optional)_ public key baked into the bundle |