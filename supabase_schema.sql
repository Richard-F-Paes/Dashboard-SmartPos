-- Limpar tabelas existentes para recriação
DROP TABLE IF EXISTS eventos_log;
DROP TABLE IF EXISTS transacoes;

-- Tabela de Transações
CREATE TABLE transacoes (
  id_sessao TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  valor_total DECIMAL(10,2),
  unidade TEXT,
  servidor TEXT,
  dispositivo TEXT,
  nsu TEXT,
  rede TEXT,
  bandeira TEXT,
  modalidade TEXT,
  bico TEXT,
  combustivel TEXT,
  litros DECIMAL(10,3),
  status_fiscal TEXT,
  finalizado BOOLEAN DEFAULT FALSE,
  raw_data JSONB, -- Para guardar qualquer dado extra do log
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Eventos Detalhados (Ciclo de Vida)
CREATE TABLE eventos_log (
  id BIGSERIAL PRIMARY KEY,
  id_sessao TEXT REFERENCES transacoes(id_sessao) ON DELETE CASCADE,
  timestamp TEXT,
  tipo TEXT,
  status TEXT,
  mensagem TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_transacoes_nsu ON transacoes(nsu);
CREATE INDEX idx_transacoes_timestamp ON transacoes(timestamp);
CREATE INDEX idx_eventos_sessao ON eventos_log(id_sessao);

-- Desativar RLS para testes (IMPORTANTE para conseguir inserir dados com a anon key)
ALTER TABLE transacoes DISABLE ROW LEVEL SECURITY;
ALTER TABLE eventos_log DISABLE ROW LEVEL SECURITY;

-- Ou criar política de acesso total para a anon key
CREATE POLICY "Permitir tudo" ON transacoes FOR ALL USING (true);
CREATE POLICY "Permitir tudo" ON eventos_log FOR ALL USING (true);
