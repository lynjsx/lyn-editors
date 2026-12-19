-- :checkhealth lyn
local M = {}

function M.check()
  local lyn, servers = require('lyn'), require('lyn.servers')
  vim.health.start('Lyn language servers')
  local root, ids = lyn.root(vim.fn.getcwd() .. '/x', {}), vim.tbl_keys(servers)
  table.sort(ids)
  vim.health.info('Looked from ' .. root)
  for _, id in ipairs(ids) do
    local cmd, why = lyn.command(id, root)
    if cmd then vim.health.ok(servers[id].name .. ': ' .. table.concat(cmd, ' ')) else vim.health.info(servers[id].name .. ': ' .. why) end
  end
end

return M
