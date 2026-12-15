# The api module used to be gated by `count = var.deploy_api ? 1 : 0`.
# It is now always created, so this block maps the old indexed address to
# the new unindexed one without destroying/recreating anything.
# Safe to remove once this state has been applied.
moved {
  from = module.api[0]
  to   = module.api
}
