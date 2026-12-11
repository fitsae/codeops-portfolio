#!/usr/bin/env bash
# Prints the twelve audit counts. Run from the project root: bash scripts/audit.sh
SRC=src
count() { grep -rE "$1" $SRC --include=*.ts 2>/dev/null | grep -v '\.spec\.ts' | wc -l | tr -d ' '; }

echo "1  process.env outside config         $(grep -rE 'process\.env' $SRC --include=*.ts | grep -v "$SRC/config/" | grep -v '\.spec\.ts' | wc -l | tr -d ' ')"
echo "2  forwardRef                          $(count 'forwardRef')"
echo "3  ApiKeyGuard references              $(count 'ApiKeyGuard|api-key\.guard')"
echo "3b AI provider key (not the guard)     $(count 'AI_API_KEY')"
echo "4  console.log calls                   $(count 'console\.log')"
echo "5  any type                            $(count ':\s*any\b|<any>|as any')"
echo "6  @nestjs/common imports in services  $(grep -rlE "from '@nestjs/common'" $SRC --include=*.service.ts | wc -l | tr -d ' ')"
echo "7  TODO or FIXME markers               $(count 'TODO|FIXME')"
echo "8  files with no tests (specs)         $(find $SRC -name '*.ts' ! -name '*.spec.ts' ! -name '*.module.ts' ! -name '*.dto.ts' ! -name 'main.ts' | wc -l | tr -d ' ')"
echo "9  hard-coded localhost URLs           $(count 'localhost:[0-9]+')"
echo "10 hard-coded secrets (eyJ, long keys) $(count 'eyJ[A-Za-z0-9_-]{10,}|dev-secret-key')"
echo "11 modules registered in app.module    $(grep -cE '^\s+[A-Za-z]+Module,?$' $SRC/app.module.ts)"
echo "12 committed .env files                $(git ls-files | grep -E '(^|/)\.env$' | wc -l | tr -d ' ')"