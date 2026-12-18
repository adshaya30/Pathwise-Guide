terraform {
  required_version = ">= 1.5.0, < 2.0.0"

  required_providers {
    render = {
      source  = "render-oss/render"
      version = "1.9.2"
    }
  }
}

provider "render" {
  owner_id                         = "tea-dc5ptpnf3r2c73fq3mhg"
  skip_deploy_after_service_update = true
}

# Adopt the live service, not a second service. Preserve dashboard settings.
resource "render_web_service" "backend" {
  name           = "Pathwise-Guide"
  plan           = "free"
  region         = "oregon"
  root_directory = "backend/"

  runtime_source = {
    docker = {
      repo_url        = "https://github.com/adshaya30/Pathwise-Guide"
      branch          = "main"
      auto_deploy     = true
      context         = "backend"
      dockerfile_path = "backend/dockerfile"
    }
  }

  lifecycle {
    prevent_destroy = true
    ignore_changes  = all
  }
}

# Free, private Redis-compatible cache. Do not recreate or upgrade.
resource "render_keyvalue" "cache" {
  name              = "pathwise-cache"
  plan              = "free"
  region            = "oregon"
  max_memory_policy = "allkeys_lru"
  ip_allow_list     = []

  lifecycle {
    prevent_destroy = true
    ignore_changes  = all
  }
}

import {
  to = render_web_service.backend
  id = "srv-dc6nt6gm7kps738a60qg"
}

import {
  to = render_keyvalue.cache
  id = "red-dcid4d5bedkc73ef974g"
}

output "backend_id" {
  value = render_web_service.backend.id
}

output "cache_id" {
  value = render_keyvalue.cache.id
}
