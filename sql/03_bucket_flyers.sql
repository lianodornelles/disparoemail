-- Pasta (bucket) onde o painel guarda o flyer de cada disparo.
-- Rode uma vez no SQL Editor do Supabase.
-- Pública: a imagem precisa abrir no e-mail de quem recebe.
-- Só quem está logado no painel consegue enviar arquivos.

insert into storage.buckets (id, name, public)
values ('flyers', 'flyers', true)
on conflict (id) do update set public = true;

drop policy if exists "flyers: logado envia" on storage.objects;
create policy "flyers: logado envia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'flyers');

drop policy if exists "flyers: logado atualiza" on storage.objects;
create policy "flyers: logado atualiza"
  on storage.objects for update to authenticated
  using (bucket_id = 'flyers');

drop policy if exists "flyers: logado lista" on storage.objects;
create policy "flyers: logado lista"
  on storage.objects for select to authenticated
  using (bucket_id = 'flyers');
