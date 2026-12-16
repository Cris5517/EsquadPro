# EsquadPro — Orçamentos & Engenharia

Aplicativo web mobile-first para estimativas de esquadrias de alumínio e vidraçaria. Interface em português do Brasil, sem dependências externas, com armazenamento local e suporte a PWA/offline.

## Executar localmente

Sirva os arquivos por HTTP local (necessário para o service worker):

```powershell
python -m http.server 8000
```

Abra `http://localhost:8000`. Também é possível usar qualquer servidor estático ou hospedagem HTTPS compatível.

## Recursos

- Configuração de itens, prévia técnica SVG e cálculo estimativo de materiais, custos e margem.
- Proposta comercial para impressão ou PDF e resumo compartilhável pelo WhatsApp.
- Histórico local, edição de preços, e exportação/importação de backup JSON.
- Manifest e service worker para instalação e uso offline após o primeiro carregamento.

Os preços pré-carregados são exemplos ilustrativos. Confirme medidas, especificações e valores com os fornecedores antes de fabricar ou apresentar uma proposta definitiva.
