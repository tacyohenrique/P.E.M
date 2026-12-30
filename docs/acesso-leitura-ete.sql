-- Usuário que o P.E.M usa para conferir o login da turma no banco da ETE Conectada.
-- Só enxerga as doze colunas abaixo: nada de CPF, notas, endereço, fotos ou documentos, e não grava nada.
-- Rodar uma vez, com o dono do banco. Depois, criar a senha pelo painel do Neon e pôr o endereço em ETE_DATABASE_URL, na Vercel.
create role pem_leitura with login nosuperuser nocreatedb nocreaterole noinherit;
alter role pem_leitura set default_transaction_read_only = on;
alter role pem_leitura set statement_timeout = '8s';
grant usage on schema public to pem_leitura;
grant select (id, school_registration, full_name, birth_date, login_blocked) on students to pem_leitura;
grant select (student_id, class_name, status, valid_from, valid_until) on enrollments to pem_leitura;
grant select (student_id, social_name) on student_details to pem_leitura;
