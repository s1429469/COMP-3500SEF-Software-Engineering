#!/usr/bin/env bash
set -eu
test -f "$1"
password="$(cat /run/secrets/oracle_app_password)"
sqlplus -s /nolog <<SQL
WHENEVER OSERROR EXIT FAILURE ROLLBACK
WHENEVER SQLERROR EXIT FAILURE ROLLBACK
CONNECT mu88/"${password}"@//localhost:1521/FREEPDB1
SET DEFINE OFF ECHO OFF
@"$1"
EXIT SUCCESS
SQL
