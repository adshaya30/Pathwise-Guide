# PathWise infrastructure — Terraform adoption

This is an import-first migration of the existing production infrastructure. It does not deploy or change the application, its UI, authentication, data, database passwords, SSL, or cache configuration.

| Stack | Existing resource | Adoption mode |
| --- | --- | --- |
| Render | Pathwise-Guide backend, Oregon, Free | Import only |
| Render | pathwise-cache, Oregon, Free, private, allkeys LRU | Import only |
| Vercel | pathwise-guide frontend | Read-only lookup (project/team IDs from the existing deployment integration; verify with a team token) |
| Supabase | Pathwise project, Singapore | Read-only pooler lookup |

## Prerequisites

Install Terraform 1.5+ (CI uses 1.11.4). On Windows, for example, use `winget install Hashicorp.Terraform` and reopen PowerShell. Generate scoped API tokens in the respective provider dashboards. Set these using a secure local environment/secret manager, not Git or chat:

- `RENDER_API_KEY` (the Render workspace ID is already configured)
- `VERCEL_API_TOKEN` (Vercel team access)
- `SUPABASE_ACCESS_TOKEN` (scoped to Pathwise)

These are management API tokens, not database passwords. No database password is needed.

## 1. Validate

From the repository root:

```powershell
terraform -chdir=infra/terraform/render init
terraform -chdir=infra/terraform/render validate
terraform -chdir=infra/terraform/vercel init
terraform -chdir=infra/terraform/vercel validate
terraform -chdir=infra/terraform/supabase init
terraform -chdir=infra/terraform/supabase validate
```

Commit the generated `.terraform.lock.hcl` files after reviewing them; provider versions are pinned.

## 2. Adopt Render without changing live resources

Use a secured, private working directory and one operator. Ensure the existing resources are accessible using the configured workspace credentials. Import only — these commands record existing resources in state and do not create or update cloud resources.

```powershell
terraform -chdir=infra/terraform/render import render_web_service.backend srv-dc6nt6gm7kps738a60qg
terraform -chdir=infra/terraform/render import render_keyvalue.cache red-dcid4d5bedkc73ef974g
terraform -chdir=infra/terraform/render state list
terraform -chdir=infra/terraform/render plan -detailed-exitcode
```

Run each import only if that resource is absent from state. Require plan exit code 0 (no changes). Exit 1 means error and exit 2 means changes: stop, investigate, and do not apply. Both resources have `prevent_destroy` and `ignore_changes = all` on purpose; Terraform is not yet enforcing changes. The import blocks additionally bind the existing IDs. Never remove them or run apply on an unreviewed plan. The Docker values reflect repository-relative paths; read the imported state privately to verify the provider's normalization before ever removing the ignore guard.

Render's free web-service update path has a reported maintenance-mode provider limitation (https://github.com/render-oss/terraform-provider-render/issues/80). Do not resolve it by upgrading the plan. Keep dashboard deployments and settings as-is until the provider's behavior has been tested safely.

## 3. Check existing external services

```powershell
terraform -chdir=infra/terraform/vercel plan
terraform -chdir=infra/terraform/supabase plan
```

These roots contain data sources only. Confirm the Vercel token has access to the specified project and team. Supabase's provider warns that the first apply after project import can change the database password (https://registry.terraform.io/providers/supabase/supabase/latest/docs/guides/tutorial); therefore do not import a managed Supabase project yet. Database migrations and existing secrets remain outside Terraform. Neither lookup requires an apply.

## State and CI safety

- Import writes Terraform state. State and plan files can contain existing environment secrets and connection strings, even when outputs omit them. Do not commit, share, upload to CI, or paste these files. Use encrypted storage with restricted access and locking for team use; migrate state into an approved private backend before multiple operators use it. The initial local-state approach requires no new cloud services or paid plans.
- GitHub Actions runs formatting, initialization and validation only; no tokens, live plan, apply, state upload or resource provisioning in CI.
- Do not enable automated apply. Subsequent managed updates must be separate reviewed changes with a secure remote state and zero unintended writes, replacements, or charges.
- Existing Vercel and Render application CI/CD remains unchanged. Terraform does not fix application SSL or latency by itself.
