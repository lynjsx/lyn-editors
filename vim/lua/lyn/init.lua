-- Starts the server of each Lyn language, in the folder of the app's lyn.json.
-- It works without setup(). Options: setup({ project_tools = true, servers = { lynpy = { cmd = { '/path/to/lynpy', 'lsp' } }, lynz = false } })
local servers = require('lyn.servers')
local M = { options = { project_tools = nil, servers = {} } }

function M.root(file, markers)
  local dir = vim.fs.dirname(file)
  local function up(names)
    local found = vim.fs.find(names, { path = dir, upward = true, limit = 1 })[1]
    return found and vim.fs.dirname(found)
  end
  return up({ 'lyn.json' }) or (#markers > 0 and up(markers)) or up({ '.git' }) or dir
end

--- The command of a language, or nil and why there is none
function M.command(id, root)
  local own = M.options.servers[id]
  if own == false then return nil, 'turned off' end
  if own and own.cmd then return own.cmd end
  local named = (vim.g.lyn_commands or {})[id]
  if named then return named end
  local server = servers[id]
  local project = M.options.project_tools
  if project == nil then project = vim.g.lyn_project_tools == 1 or vim.g.lyn_project_tools == true end
  local there
  for _, path in ipairs(server.project) do
    local file = root .. '/' .. path
    if vim.fn.filereadable(file) == 1 then
      there = path
      if project then return id == 'lyn' and { 'php', file, 'lsp' } or { file, 'lsp' } end
      break
    end
  end
  -- The commands of PHP and Go have the same name, so for PHP the one on the PATH may be the wrong one
  if id ~= 'lyn' and vim.fn.executable(server.cli) == 1 then return { server.cli, 'lsp' } end
  if there then return nil, there .. ' is in the project, but project_tools is off' end
  return nil, server.cli .. ' was not found'
end

function M.attach(buf)
  local id = vim.bo[buf].filetype
  local file = vim.api.nvim_buf_get_name(buf)
  if not servers[id] or file == '' or vim.bo[buf].buftype ~= '' then return end
  local root = M.root(file, servers[id].markers)
  local cmd = M.command(id, root)
  if not cmd then return end
  local own = M.options.servers[id] or {}
  return vim.lsp.start(vim.tbl_extend('force', { name = servers[id].id .. '-lsp', root_dir = root, cmd_cwd = root, get_language_id = function() return servers[id].id end }, own, { cmd = cmd }), { bufnr = buf })
end

function M.start()
  vim.api.nvim_create_autocmd('FileType', {
    group = vim.api.nvim_create_augroup('lyn', { clear = true }),
    pattern = vim.tbl_keys(servers),
    callback = function(event) M.attach(event.buf) end,
  })
end

function M.setup(options)
  M.options = vim.tbl_extend('force', M.options, options or {})
end

return M
