terraform {
  required_version = ">= 1.5.0, < 2.0.0"

  required_providers {
    supabase = {
      source  = "supabase/supabase"
      version = "1.12.1"
    }
  }
}

provider "supabase" {}

# Read metadata only. A managed supabase_project can rotate the database password.
data "supabase_pooler" "database" {
  project_ref = "lygsnlknbkochocevupx"
}

# Do not output the connection strings. State may still contain them.
output "project_ref" {
  value = data.supabase_pooler.database.project_ref
}
