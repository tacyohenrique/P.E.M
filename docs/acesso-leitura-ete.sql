-- Usuário que o P.E.M usa para conferir o login da turma no banco da ETE Conectada.
-- Só enxerga as doze colunas abaixo: nada de CPF, notas, endereço, fotos ou documentos, e não grava nada.
-- Rodar uma vez, com o dono do banco. Depois, criar a senha pelo painel do Neon e pôr o endereço em ETE_DATABASE_URL, na Vercel.
-- Antes de trocar a conexão, rodar docs/verificar-acesso-leitura-ete.sql no banco autorizado:
-- todas as verificações de metadados precisam ser true. NOINHERIT não bloqueia grants a PUBLIC.
-- Não remova grants a PUBLIC automaticamente: outras aplicações podem depender deles.
-- As colunas concedidas podem conter outras turmas; as consultas do P.E.M. filtram a turma e a vigência.
create role pem_leitura with login nosuperuser nocreatedb nocreaterole noinherit;
alter role pem_leitura set default_transaction_read_only = on;
alter role pem_leitura set statement_timeout = '8s';
grant usage on schema public to pem_leitura;
grant select (id, school_registration, full_name, birth_date, login_blocked) on public.students to pem_leitura;
grant select (student_id, class_name, status, valid_from, valid_until) on public.enrollments to pem_leitura;
grant select (student_id, social_name) on public.student_details to pem_leitura;
