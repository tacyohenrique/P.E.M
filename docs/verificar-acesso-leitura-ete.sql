-- Apenas metadados; executar como responsável pelo banco, após criar a role.
-- Não retorna nomes, matrículas, conteúdo ou credenciais. Todas as verificações devem ser true.
with role_info as (
 select oid,rolcanlogin,rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolreplication,rolbypassrls
 from pg_roles where rolname='pem_leitura'
), expected(table_name,column_name) as (
 values ('students','id'),('students','school_registration'),('students','full_name'),('students','birth_date'),('students','login_blocked'),
        ('enrollments','student_id'),('enrollments','class_name'),('enrollments','status'),('enrollments','valid_from'),('enrollments','valid_until'),
        ('student_details','student_id'),('student_details','social_name')
), relations as (
 select c.oid,n.oid as schema_oid,n.nspname,c.relname
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where c.relkind in ('r','p','v','m','f') and n.nspname !~ '^pg_' and n.nspname<>'information_schema'
), readable as (
 select r.nspname,r.relname,a.attname
 from relations r join pg_attribute a on a.attrelid=r.oid
 cross join role_info u
 where a.attnum>0 and not a.attisdropped and has_schema_privilege(u.oid,r.schema_oid,'USAGE')
   and has_column_privilege(u.oid,r.oid,a.attnum,'SELECT')
), login_columns as (
 select table_name,column_name from expected
 except select relname,attname from readable where nspname='public'
), extra_columns as (
 select nspname,relname,attname from readable
 except select 'public',table_name,column_name from expected
)
select 'role_restrita' as verificacao,coalesce((select rolcanlogin and not (rolsuper or rolcreatedb or rolcreaterole or rolinherit or rolreplication or rolbypassrls) from role_info),false) as ok
union all
select 'sem_outros_papeis',exists(select 1 from role_info) and not exists(select 1 from pg_auth_members m join role_info u on m.member=u.oid)
union all
select 'colunas_necessarias_legiveis',exists(select 1 from role_info) and not exists(select 1 from login_columns)
union all
select 'nenhuma_coluna_extra_legivel',exists(select 1 from role_info) and not exists(select 1 from extra_columns)
union all
select 'nenhuma_escrita_em_tabela',exists(select 1 from role_info) and not exists(
 select 1 from relations r cross join role_info u where
 has_table_privilege(u.oid,r.oid,'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') or
 has_any_column_privilege(u.oid,r.oid,'INSERT,UPDATE,REFERENCES'))
union all
select 'nenhuma_criacao_permanente',exists(select 1 from role_info) and not exists(
 select 1 from pg_namespace n cross join role_info u where n.nspname !~ '^pg_' and has_schema_privilege(u.oid,n.oid,'CREATE')
) and not exists(select 1 from role_info u where has_database_privilege(u.oid,current_database(),'CREATE'));
