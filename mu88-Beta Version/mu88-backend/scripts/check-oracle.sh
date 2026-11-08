#!/usr/bin/env bash
set -eu
password="$(cat /run/secrets/oracle_app_password)"
# Never enable shell tracing here: the SQL connection contains a password.
sqlplus -s /nolog <<SQL
WHENEVER OSERROR EXIT FAILURE
WHENEVER SQLERROR EXIT FAILURE
CONNECT mu88/"${password}"@//localhost:1521/FREEPDB1
SET HEADING OFF FEEDBACK OFF
SELECT 'USER=' || USER || ', PDB=' || SYS_CONTEXT('USERENV', 'CON_NAME') FROM DUAL;
SELECT 'DATABASE_QUERY_OK' FROM DUAL;
EXIT SUCCESS
SQL
