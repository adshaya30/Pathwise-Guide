terraform {
  required_version = ">= 1.5.0, < 2.0.0"

  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "5.33.2"
    }
  }
}

provider "vercel" {}

# Read the existing frontend; do not modify deploy, domain or env settings.
data "vercel_project" "frontend" {
  id      = "prj_JAW9nUdzTTTcrdZdWDBVsZj4pXgm"
  team_id = "team_plA7q7H96vSA8lnp81mKukHe"
}

output "frontend_project_id" {
  value = data.vercel_project.frontend.id
}
