terraform {
  required_version = ">= 1.10, < 2"
  required_providers {
    helm = {
      source  = "hashicorp/helm"
      version = "3.3.0"
    }
  }

  backend "kubernetes" {}
}

locals {
  target  = jsondecode(file("${path.module}/target.json"))
  chart   = abspath("${path.module}/chart")
  release = yamldecode(file("${local.chart}/Chart.yaml")).name
  # The provider cannot infer edits to a local chart that retains its version.
  digest = sha256(jsonencode({ for path in fileset(local.chart, "**") : path => filesha256("${local.chart}/${path}") }))
}

provider "helm" {
  kubernetes = {
    config_path    = local.target.kubeconfig
    config_context = local.target.context
  }
}

resource "helm_release" "product" {
  name              = local.release
  namespace         = local.target.namespace
  chart             = "./chart"
  description       = "${local.release} · chart ${local.digest}"
  values            = [file("${path.module}/values.yaml")]
  create_namespace  = false
  dependency_update = false
  take_ownership    = false
  upgrade_install   = false
  force_update      = false
  atomic            = true
  cleanup_on_fail   = true
  wait              = true
  wait_for_jobs     = true
  lint              = true
  timeout           = 900
  max_history       = 10
  reset_values      = true
  reuse_values      = false

  lifecycle {
    prevent_destroy = true
    precondition {
      condition = (
        local.target.chart == local.release &&
        trimspace(local.target.context) != "" &&
        can(regex("^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$", local.target.namespace)) &&
        startswith(local.target.kubeconfig, "/") &&
        fileexists(local.target.kubeconfig) &&
        length(trimspace(file("${path.module}/values.yaml"))) > 0
      )
      error_message = "Stage the correct product with a namespace, context, readable kubeconfig and complete values."
    }
  }
}

output "release" {
  description = "Compare the installed Helm revision in this cluster with the reviewed plan."
  value = {
    name      = helm_release.product.name
    namespace = helm_release.product.namespace
    status    = helm_release.product.status
    digest    = local.digest
  }
}
