<#
  setup-prisma.ps1 - Day 80: PostgreSQL behind the repositories, in one run.
  Run from the project root:
      powershell -ExecutionPolicy Bypass -File .\setup-prisma.ps1
  Safe to run again. Every file it replaces is copied to backup-prisma-<time>\ first.
  Prints PASS / FIX / FAIL for each step. Never prints secret values.

  Compatible with nvm-windows v2 (Community Edition) where the shims are
  node.exe / npm.exe / npx.exe rather than node.exe / npm.cmd / npx.cmd.
  All package-runner calls use bare 'npm' / 'npx' so PowerShell resolves
  whichever shim exists on PATH.
#>

$ErrorActionPreference = 'Continue'
$Root    = (Get-Location).Path
$Stamp   = Get-Date -Format 'yyyyMMdd-HHmmss'
$Backup  = Join-Path $Root "backup-prisma-$Stamp"
$Utf8    = New-Object System.Text.UTF8Encoding($false)
$Results = New-Object System.Collections.ArrayList

function Record([string]$Check, [string]$Status, [string]$Detail) {
    [void]$Results.Add([pscustomobject]@{ Check = $Check; Status = $Status; Detail = $Detail })
    $color = switch ($Status) { 'PASS' { 'Green' } 'FIX' { 'Yellow' } default { 'Red' } }
    Write-Host ("[{0}] {1} - {2}" -f $Status, $Check, $Detail) -ForegroundColor $color
}

function Step([string]$Title) { Write-Host ("`n== {0} ==" -f $Title) -ForegroundColor Cyan }

function Show-Summary {
    Step 'Summary'
    $Results | Format-Table -AutoSize -Wrap
    $p = @($Results | Where-Object { $_.Status -eq 'PASS' }).Count
    $f = @($Results | Where-Object { $_.Status -eq 'FIX' }).Count
    $x = @($Results | Where-Object { $_.Status -eq 'FAIL' }).Count
    Write-Host ("PASS {0}   FIX {1}   FAIL {2}" -f $p, $f, $x) -ForegroundColor Cyan
}

function Stop-Now([string]$Why) {
    Record 'Stopped' 'FAIL' $Why
    Show-Summary
    exit 1
}

function Invoke-Native([string]$File, [string[]]$ArgList) {
    $out = & $File @ArgList 2>&1
    return [pscustomobject]@{ Code = $LASTEXITCODE; Text = (($out | Out-String).Trim()) }
}

function Backup-File([string]$Rel) {
    $path = Join-Path $Root $Rel
    if (Test-Path $path) {
        $dst = Join-Path $Backup $Rel
        New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent) | Out-Null
        Copy-Item $path $dst -Force
    }
}

function Write-File([string]$Rel, [string]$Content) {
    Backup-File $Rel
    $path = Join-Path $Root $Rel
    New-Item -ItemType Directory -Force -Path (Split-Path $path -Parent) | Out-Null
    [System.IO.File]::WriteAllText($path, $Content, $Utf8)
}

Set-Location $Root

# ---------------------------------------------------------------- 1. Preconditions
Step '1. Preconditions'
$required = @(
    'package.json', '.env', 'src\main.ts', 'src\app.module.ts', 'src\config\config.ts',
    'src\orders\order.repository.ts', 'src\orders\orders.module.ts', 'src\orders\orders.service.ts',
    'src\auth\user.repository.ts', 'src\auth\auth.module.ts',
    'src\dishes\dishes.repository.ts', 'src\dishes\dishes.module.ts', 'src\dishes\dish.policy.ts',
    'src\common\filters\all-exceptions.filter.ts'
)
$missing = @($required | Where-Object { -not (Test-Path (Join-Path $Root $_)) })
if ($missing.Count -gt 0) { Stop-Now ("missing files: {0}" -f ($missing -join ', ')) }
Record 'Required files' 'PASS' ("{0} present" -f $required.Count)

$envText = Get-Content (Join-Path $Root '.env') -Raw
if ($envText -notmatch 'DATABASE_URL=postgresql://addis:[^@\r\n]+@localhost:5432/addis_eats') {
    Stop-Now 'DATABASE_URL in .env must be postgresql://addis:PASSWORD@localhost:5432/addis_eats (password without @ : / # characters)'
}
$dbPassword = [regex]::Match($envText, 'DATABASE_URL=postgresql://addis:([^@\r\n]+)@').Groups[1].Value
Record 'DATABASE_URL' 'PASS' 'points at addis_eats (value hidden)'

$pgRoot = 'C:\Program Files\PostgreSQL'
$psql = Get-ChildItem "$pgRoot\*\bin\psql.exe" -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1
if ($psql) { Record 'psql' 'PASS' $psql.FullName } else { Stop-Now 'psql.exe not found under C:\Program Files\PostgreSQL' }

# ---------------------------------------------------------------- 2. Stop any running API
Step '2. Stop the running API on port 3000'
$listen = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($listen) {
    $listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
    Record 'Port 3000' 'FIX' 'stopped the running API so it restarts on the new code'
} else { Record 'Port 3000' 'PASS' 'free' }

# ---------------------------------------------------------------- 3. Packages
Step '3. Packages'

# ERESOLVE is npm's strict peer-dependency check. The new Prisma 6 packages can
# conflict with an older tree. Enable legacy-peer-deps in a project-level .npmrc
# so both npm install and any npx-triggered install inherit the setting.
$npmrcPath = Join-Path $Root '.npmrc'
$npmrcText = if (Test-Path $npmrcPath) { Get-Content $npmrcPath -Raw } else { '' }
if ($npmrcText -notmatch 'legacy-peer-deps\s*=\s*true') {
    Backup-File '.npmrc'
    $newNpmrc = if ($npmrcText -and $npmrcText.Trim()) { $npmrcText.TrimEnd() + "`r`nlegacy-peer-deps=true`r`n" } else { "legacy-peer-deps=true`r`n" }
    [System.IO.File]::WriteAllText($npmrcPath, $newNpmrc, $Utf8)
    Record '.npmrc' 'FIX' 'legacy-peer-deps=true (npm install will not fail on peer conflicts)'
} else {
    Record '.npmrc' 'PASS' 'legacy-peer-deps already enabled'
}

$r = Invoke-Native 'npm' @('install', '@prisma/client@6', 'dotenv', '--no-audit', '--no-fund', '--legacy-peer-deps')
if ($r.Code -eq 0) { Record 'Runtime packages' 'PASS' '@prisma/client@6, dotenv' }
else { Stop-Now ("npm install failed: {0}" -f (($r.Text -split "`n") | Select-Object -Last 4 | Out-String)) }

$r = Invoke-Native 'npm' @('install', '-D', 'prisma@6', 'ts-node', '--no-audit', '--no-fund', '--legacy-peer-deps')
if ($r.Code -eq 0) { Record 'Dev packages' 'PASS' 'prisma@6, ts-node' }
else { Stop-Now ("npm install -D failed: {0}" -f (($r.Text -split "`n") | Select-Object -Last 4 | Out-String)) }

# ---------------------------------------------------------------- 4. package.json scripts
Step '4. package.json: prisma seed and db scripts'
Backup-File 'package.json'
$jsPath = Join-Path $env:TEMP 'setup-prisma-pkg.js'
$jsEdit = @'
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('package.json', 'utf8'));
p.prisma = { seed: 'ts-node --transpile-only prisma/seed.ts' };
p.scripts = p.scripts || {};
p.scripts.seed = 'prisma db seed';
p.scripts['db:reset'] = 'prisma migrate reset --force';
p.scripts['db:deploy'] = 'prisma migrate deploy';
fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');
console.log('ok');
'@
[System.IO.File]::WriteAllText($jsPath, $jsEdit, $Utf8)
$r = Invoke-Native 'node' @($jsPath)
Remove-Item $jsPath -ErrorAction SilentlyContinue
if ($r.Code -eq 0) { Record 'package.json' 'FIX' 'prisma.seed, db:reset and db:deploy set' }
else { Stop-Now 'could not update package.json' }

# ---------------------------------------------------------------- 5. Config loads .env first
Step '5. Configuration loads .env before validation'
$cfgRel = 'src\config\config.ts'
$cfg = Get-Content (Join-Path $Root $cfgRel) -Raw
if ($cfg -notmatch "import 'dotenv/config'") {
    Write-File $cfgRel ("import 'dotenv/config';`r`n" + $cfg)
    Record $cfgRel 'FIX' 'loads .env first, so validation and Prisma see the same values'
} else { Record $cfgRel 'PASS' 'already loads .env' }

# ---------------------------------------------------------------- 6. Domain types (match the repositories)
Step '6. Domain types'
Write-File 'src\auth\user.ts' @'
export interface User {
  id: string;
  name?: string;
  email: string;
  passwordHash: string;
  roles: string[];
  restaurantId?: number;
  refreshHash: string | null;
}
'@
Record 'src\auth\user.ts' 'FIX' 'User has name, restaurantId and refreshHash'

Write-File 'src\orders\order.ts' @'
export const ORDER_STATUSES = [
  'PENDING',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderLine {
  dishId: number;
  quantity: number;
  unitPriceSantim: number;
}

export interface Order {
  id: number;
  customerId: string;
  restaurantId: number;
  courierId?: string;
  status: OrderStatus;
  totalSantim: number;
  lines: OrderLine[];
}
'@
Record 'src\orders\order.ts' 'FIX' 'Order carries lines with unitPriceSantim'

Write-File 'src\orders\orders.seed.ts' @'
import { Order } from './order';

// Same ids and owners as prisma/seed.ts. Used only by the in-memory repository, which is kept but not provided.
export const ORDER_SEED: Order[] = [
  { id: 1, customerId: 'u-1', restaurantId: 1, status: 'PENDING', totalSantim: 45000,
    lines: [{ dishId: 1, quantity: 1, unitPriceSantim: 45000 }] },
  { id: 2, customerId: 'u-1', restaurantId: 2, courierId: 'u-3', status: 'DELIVERED', totalSantim: 42000,
    lines: [{ dishId: 3, quantity: 1, unitPriceSantim: 42000 }] },
  { id: 3, customerId: 'u-2', restaurantId: 1, status: 'PREPARING', totalSantim: 38000,
    lines: [{ dishId: 2, quantity: 1, unitPriceSantim: 38000 }] },
  { id: 4, customerId: 'u-2', restaurantId: 1, status: 'PENDING', totalSantim: 45000,
    lines: [{ dishId: 1, quantity: 1, unitPriceSantim: 45000 }] },
  { id: 5, customerId: 'u-2', restaurantId: 3, courierId: 'u-3', status: 'OUT_FOR_DELIVERY', totalSantim: 25000,
    lines: [{ dishId: 5, quantity: 1, unitPriceSantim: 25000 }] },
  { id: 6, customerId: 'u-1', restaurantId: 2, status: 'CANCELLED', totalSantim: 55000,
    lines: [{ dishId: 4, quantity: 1, unitPriceSantim: 55000 }] },
];
'@
Record 'src\orders\orders.seed.ts' 'FIX' 'seed carries lines, matching the Prisma seed'

# ---------------------------------------------------------------- 7. Prisma schema and seed
Step '7. Prisma schema and seed'
Write-File 'prisma\schema.prisma' @'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Restaurant {
  id        Int      @id @default(autoincrement())
  name      String
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  dishes    Dish[]
  orders    Order[]
  users     User[]

  @@map("restaurants")
}

model User {
  id            String      @id
  name          String?
  email         String      @unique
  passwordHash  String      @map("password_hash")
  refreshHash   String?     @map("refresh_hash")
  roles         String[]    @default(["customer"])
  restaurantId  Int?        @map("restaurant_id")
  restaurant    Restaurant? @relation(fields: [restaurantId], references: [id])
  createdAt     DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  ordersPlaced  Order[]     @relation("CustomerOrders")
  ordersCarried Order[]     @relation("CourierOrders")

  @@map("users")
}

model Dish {
  id           Int         @id @default(autoincrement())
  restaurantId Int         @map("restaurant_id")
  name         String
  priceSantim  Int         @map("price_santim")
  available    Boolean     @default(true)
  restaurant   Restaurant  @relation(fields: [restaurantId], references: [id])
  orderItems   OrderItem[]

  @@map("dishes")
}

model Order {
  id           Int         @id @default(autoincrement())
  customerId   String      @map("customer_id")
  courierId    String?     @map("courier_id")
  restaurantId Int         @map("restaurant_id")
  status       String      @default("PENDING")
  totalSantim  Int         @map("total_santim")
  createdAt    DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  customer     User        @relation("CustomerOrders", fields: [customerId], references: [id])
  courier      User?       @relation("CourierOrders", fields: [courierId], references: [id])
  restaurant   Restaurant  @relation(fields: [restaurantId], references: [id])
  items        OrderItem[]

  @@map("orders")
}

model OrderItem {
  id              Int   @id @default(autoincrement())
  orderId         Int   @map("order_id")
  dishId          Int   @map("dish_id")
  quantity        Int
  unitPriceSantim Int   @map("unit_price_santim")
  order           Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
  dish            Dish  @relation(fields: [dishId], references: [id])

  @@map("order_items")
}
'@
Record 'prisma\schema.prisma' 'FIX' 'written: restaurants, users, dishes, orders, order_items'

Write-File 'prisma\seed.ts' @'
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { config } from '../src/config/config';

const prisma = new PrismaClient();

const RESTAURANTS = [
  { id: 1, name: 'Habesha Kitchen' },
  { id: 2, name: 'Bole Grill' },
  { id: 3, name: 'Kirkos Cafe' },
  { id: 4, name: 'Yeka Bites' },
];

const DISHES = [
  { id: 1, restaurantId: 1, name: 'Doro Wat', priceSantim: 45000 },
  { id: 2, restaurantId: 1, name: 'Injera Platter', priceSantim: 38000 },
  { id: 3, restaurantId: 2, name: 'Tibs', priceSantim: 42000 },
  { id: 4, restaurantId: 2, name: 'Kitfo', priceSantim: 55000 },
  { id: 5, restaurantId: 3, name: 'Shiro', priceSantim: 25000 },
  { id: 6, restaurantId: 3, name: 'Fresh Juice', priceSantim: 15000 },
  { id: 7, restaurantId: 4, name: 'Sambusa', priceSantim: 12000 },
  { id: 8, restaurantId: 4, name: 'Chicken Sandwich', priceSantim: 30000 },
];

const USERS: Array<{ id: string; email: string; roles: string[]; restaurantId?: number }> = [
  { id: 'u-1', email: 'abebe@addiseats.test', roles: ['customer'] },
  { id: 'u-2', email: 'sara@addiseats.test', roles: ['customer'] },
  { id: 'u-3', email: 'dawit@addiseats.test', roles: ['courier'] },
  { id: 'u-4', email: 'hanna@addiseats.test', roles: ['restaurant'], restaurantId: 1 },
  { id: 'u-5', email: 'selam@addiseats.test', roles: ['staff'] },
  { id: 'u-6', email: 'almaz@addiseats.test', roles: ['customer'] },
];

const ORDERS: Array<{
  id: number; customerId: string; restaurantId: number; courierId: string | null;
  status: string; lines: Array<{ dishId: number; unitPriceSantim: number }>;
}> = [
  { id: 1, customerId: 'u-1', restaurantId: 1, courierId: null, status: 'PENDING', lines: [{ dishId: 1, unitPriceSantim: 45000 }] },
  { id: 2, customerId: 'u-1', restaurantId: 2, courierId: 'u-3', status: 'DELIVERED', lines: [{ dishId: 3, unitPriceSantim: 42000 }] },
  { id: 3, customerId: 'u-2', restaurantId: 1, courierId: null, status: 'PREPARING', lines: [{ dishId: 2, unitPriceSantim: 38000 }] },
  { id: 4, customerId: 'u-2', restaurantId: 1, courierId: null, status: 'PENDING', lines: [{ dishId: 1, unitPriceSantim: 45000 }] },
  { id: 5, customerId: 'u-2', restaurantId: 3, courierId: 'u-3', status: 'OUT_FOR_DELIVERY', lines: [{ dishId: 5, unitPriceSantim: 25000 }] },
  { id: 6, customerId: 'u-1', restaurantId: 2, courierId: null, status: 'CANCELLED', lines: [{ dishId: 4, unitPriceSantim: 55000 }] },
];

async function main(): Promise<void> {
  const hash = await argon2.hash(config.SEED_PASSWORD);

  for (const r of RESTAURANTS) {
    await prisma.restaurant.upsert({ where: { id: r.id }, update: { name: r.name }, create: r });
  }
  for (const d of DISHES) {
    await prisma.dish.upsert({ where: { id: d.id }, update: {}, create: d });
  }
  for (const u of USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        id: u.id,
        email: u.email,
        passwordHash: hash,
        roles: u.roles,
        restaurantId: u.restaurantId ?? null,
      },
    });
  }
  for (const o of ORDERS) {
    if (await prisma.order.findUnique({ where: { id: o.id } })) continue;
    await prisma.order.create({
      data: {
        id: o.id,
        customerId: o.customerId,
        restaurantId: o.restaurantId,
        courierId: o.courierId,
        status: o.status,
        totalSantim: o.lines.reduce((sum, l) => sum + l.unitPriceSantim, 0),
        items: {
          create: o.lines.map((l) => ({ dishId: l.dishId, quantity: 1, unitPriceSantim: l.unitPriceSantim })),
        },
      },
    });
  }

  // Explicit ids skip the sequences, so move each sequence past the seeded rows.
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('restaurants','id'), (SELECT MAX(id) FROM restaurants))`;
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('dishes','id'), (SELECT MAX(id) FROM dishes))`;
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('orders','id'), (SELECT MAX(id) FROM orders))`;

  console.log('seed complete');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
'@
Record 'prisma\seed.ts' 'FIX' 'written: restaurants, dishes, users, orders (idempotent)'

$oldSeed = Join-Path $Root 'src\seed\seed.ts'
if (Test-Path $oldSeed) {
    Backup-File 'src\seed\seed.ts'
    Remove-Item $oldSeed -Force
    Record 'src\seed\seed.ts' 'FIX' 'replaced by prisma\seed.ts (backup kept)'
} else { Record 'src\seed\seed.ts' 'PASS' 'not present' }

# ---------------------------------------------------------------- 8. PrismaService and PrismaModule
Step '8. PrismaService and PrismaModule'
Write-File 'src\prisma\prisma.service.ts' @'
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('PostgreSQL connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
'@
Record 'src\prisma\prisma.service.ts' 'FIX' 'connects on start, disconnects on shutdown'

Write-File 'src\prisma\prisma.module.ts' @'
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
'@
Record 'src\prisma\prisma.module.ts' 'FIX' 'global module'

# ---------------------------------------------------------------- 9. Repositories
Step '9. Repositories (the only files that import Prisma)'
Write-File 'src\orders\prisma-orders.repository.ts' @'
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Order, OrderLine, OrderStatus } from './order';
import type { OrderRepository } from './order.repository';

const WITH_ITEMS = { items: true } as const;

// Local shape of an order row with its lines. Prisma's types stop at this file.
interface OrderRow {
  id: number;
  customerId: string;
  restaurantId: number;
  courierId: string | null;
  status: string;
  totalSantim: number;
  items: Array<{ dishId: number; quantity: number; unitPriceSantim: number }>;
}

function toDomain(row: OrderRow): Order {
  return {
    id: row.id,
    customerId: row.customerId,
    restaurantId: row.restaurantId,
    courierId: row.courierId ?? undefined,
    status: row.status as OrderStatus,
    totalSantim: row.totalSantim,
    lines: row.items.map((i): OrderLine => ({
      dishId: i.dishId,
      quantity: i.quantity,
      unitPriceSantim: i.unitPriceSantim,
    })),
  };
}

@Injectable()
export class PrismaOrdersRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Order[]> {
    const rows = await this.prisma.order.findMany({ include: WITH_ITEMS, orderBy: { id: 'asc' } });
    return rows.map(toDomain);
  }

  async findById(id: number): Promise<Order | undefined> {
    const row = await this.prisma.order.findUnique({ where: { id }, include: WITH_ITEMS });
    return row ? toDomain(row) : undefined;
  }

  // The header and every line share one transaction. A failing line rolls the header back too.
  async create(input: Omit<Order, 'id'>): Promise<Order> {
    const row = await this.prisma.$transaction(async (tx) => {
      const header = await tx.order.create({
        data: {
          customerId: input.customerId,
          restaurantId: input.restaurantId,
          courierId: input.courierId ?? null,
          status: input.status,
          totalSantim: input.totalSantim,
        },
      });
      for (const line of input.lines) {
        await tx.orderItem.create({
          data: {
            orderId: header.id,
            dishId: line.dishId,
            quantity: line.quantity,
            unitPriceSantim: line.unitPriceSantim,
          },
        });
      }
      return tx.order.findUniqueOrThrow({ where: { id: header.id }, include: WITH_ITEMS });
    });
    return toDomain(row);
  }

  async save(order: Order): Promise<Order> {
    const row = await this.prisma.order.update({
      where: { id: order.id },
      data: { status: order.status, courierId: order.courierId ?? null },
      include: WITH_ITEMS,
    });
    return toDomain(row);
  }
}
'@
Record 'src\orders\prisma-orders.repository.ts' 'FIX' 'transactional create, same interface'

Write-File 'src\auth\prisma-user.repository.ts' @'
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { User } from './user';
import type { UserRepository } from './user.repository';

interface UserRow {
  id: string;
  name: string | null;
  email: string;
  passwordHash: string;
  refreshHash: string | null;
  roles: string[];
  restaurantId: number | null;
}

function toDomain(r: UserRow): User {
  return {
    id: r.id,
    name: r.name ?? undefined,
    email: r.email,
    passwordHash: r.passwordHash,
    refreshHash: r.refreshHash,
    roles: r.roles,
    restaurantId: r.restaurantId ?? undefined,
  };
}

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const row = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    return row ? toDomain(row) : undefined;
  }

  async findById(id: string): Promise<User | undefined> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomain(row) : undefined;
  }

  async create(user: User): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        id: user.id,
        name: user.name ?? null,
        email: user.email.toLowerCase(),
        passwordHash: user.passwordHash,
        roles: user.roles,
        restaurantId: user.restaurantId ?? null,
        refreshHash: user.refreshHash,
      },
    });
    return toDomain(row);
  }

  async setRefreshHash(id: string, refreshHash: string | null): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { refreshHash } });
  }
}
'@
Record 'src\auth\prisma-user.repository.ts' 'FIX' 'same interface, email unique'

Write-File 'src\dishes\prisma-dish.repository.ts' @'
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Dish, DishRepository } from './dishes.repository';

interface DishRow {
  id: number;
  restaurantId: number;
  name: string;
  priceSantim: number;
  available: boolean;
}

const toDomain = (r: DishRow): Dish => ({
  id: r.id,
  restaurantId: r.restaurantId,
  name: r.name,
  priceSantim: r.priceSantim,
  available: r.available,
});

@Injectable()
export class PrismaDishRepository implements DishRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Dish[]> {
    const rows = await this.prisma.dish.findMany({ orderBy: { id: 'asc' } });
    return rows.map(toDomain);
  }

  async findById(id: number): Promise<Dish | undefined> {
    const row = await this.prisma.dish.findUnique({ where: { id } });
    return row ? toDomain(row) : undefined;
  }

  async create(input: Omit<Dish, 'id'>): Promise<Dish> {
    const row = await this.prisma.dish.create({
      data: {
        restaurantId: input.restaurantId,
        name: input.name,
        priceSantim: input.priceSantim,
        available: input.available,
      },
    });
    return toDomain(row);
  }

  async save(dish: Dish): Promise<Dish> {
    const row = await this.prisma.dish.update({
      where: { id: dish.id },
      data: { name: dish.name, priceSantim: dish.priceSantim, available: dish.available },
    });
    return toDomain(row);
  }
}
'@
Record 'src\dishes\prisma-dish.repository.ts' 'FIX' 'same interface'

# ---------------------------------------------------------------- 10. Modules
Step '10. Wire the modules (controllers untouched)'
Write-File 'src\orders\orders.module.ts' @'
import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrderPolicy } from './order.policy';
import { ORDER_REPOSITORY } from './order.repository';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PrismaOrdersRepository } from './prisma-orders.repository';

@Module({
  imports: [CatalogModule, NotificationsModule],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    OrderPolicy,
    PrismaOrdersRepository,
    { provide: ORDER_REPOSITORY, useExisting: PrismaOrdersRepository },
  ],
  exports: [OrdersService, OrderPolicy],
})
export class OrdersModule {}
'@
Record 'src\orders\orders.module.ts' 'FIX' 'uses PrismaOrdersRepository'

Write-File 'src\auth\auth.module.ts' @'
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { PrismaUserRepository } from './prisma-user.repository';
import { USER_REPOSITORY } from './user.repository';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          algorithm: 'HS256' as const,
          expiresIn: Number(config.getOrThrow<string>('ACCESS_TTL_SECONDS')),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    PrismaUserRepository,
    { provide: USER_REPOSITORY, useExisting: PrismaUserRepository },
  ],
  exports: [JwtModule, USER_REPOSITORY],
})
export class AuthModule {}
'@
Record 'src\auth\auth.module.ts' 'FIX' 'uses PrismaUserRepository'

Write-File 'src\dishes\dishes.module.ts' @'
import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { DishPolicy } from './dish.policy';
import { DishesController } from './dishes.controller';
import { DISH_REPOSITORY } from './dishes.repository';
import { DishesService } from './dishes.service';
import { PrismaDishRepository } from './prisma-dish.repository';

@Module({
  imports: [CatalogModule],
  controllers: [DishesController],
  providers: [
    DishesService,
    DishPolicy,
    PrismaDishRepository,
    { provide: DISH_REPOSITORY, useExisting: PrismaDishRepository },
  ],
  exports: [DishesService],
})
export class DishesModule {}
'@
Record 'src\dishes\dishes.module.ts' 'FIX' 'uses PrismaDishRepository'

$appRel = 'src\app.module.ts'
$app = Get-Content (Join-Path $Root $appRel) -Raw
if ($app -notmatch 'PrismaModule') {
    $app = "import { PrismaModule } from './prisma/prisma.module';`r`n" + $app
    $app = [regex]::Replace($app, 'imports:\s*\[', "imports: [`r`n    PrismaModule,", 1)
    Write-File $appRel $app
    Record $appRel 'FIX' 'PrismaModule imported and listed first'
} else { Record $appRel 'PASS' 'PrismaModule already present' }

# ---------------------------------------------------------------- 11. Exception filter and its tests
Step '11. Exception filter maps database errors to the envelope'
Write-File 'src\common\filters\all-exceptions.filter.ts' @'
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId: string | null;
}

interface BodyParserError { type: string; status?: number }
interface DatabaseError { code: string; meta?: Record<string, unknown> }
interface Mapped { status: number; error: string; message: string }

function isBodyParserError(e: unknown): e is BodyParserError {
  return typeof e === 'object' && e !== null && typeof (e as BodyParserError).type === 'string';
}

function isDatabaseError(e: unknown): e is DatabaseError {
  if (typeof e !== 'object' || e === null) return false;
  const code = (e as DatabaseError).code;
  return typeof code === 'string' && (/^P\d{4}$/.test(code) || /^\d{5}$/.test(code));
}

const CONFLICT = 'The write conflicted with another request. Please retry.';
const RULE = 'A business rule was violated';

// Prisma codes first. A SQLSTATE is read from the code itself or from meta.code on raw errors.
function mapDatabaseError(e: DatabaseError): Mapped | undefined {
  switch (e.code) {
    case 'P2002':
      return { status: 409, error: 'Conflict', message: `A record with this ${String(e.meta?.target ?? 'value')} already exists` };
    case 'P2003':
      return { status: 400, error: 'Bad Request', message: 'A referenced record does not exist' };
    case 'P2025':
      return { status: 404, error: 'Not Found', message: 'Record not found' };
    case 'P2004':
      return { status: 422, error: 'Unprocessable Entity', message: RULE };
    case 'P2034':
      return { status: 409, error: 'Conflict', message: CONFLICT };
  }
  const metaCode = e.meta?.code;
  const sqlState = typeof metaCode === 'string' ? metaCode : /^\d{5}$/.test(e.code) ? e.code : undefined;
  switch (sqlState) {
    case '23514':
      return { status: 422, error: 'Unprocessable Entity', message: RULE };
    case '23505':
      return { status: 409, error: 'Conflict', message: 'A record with this value already exists' };
    case '23503':
      return { status: 400, error: 'Bad Request', message: 'A referenced record does not exist' };
    case '40001':
    case '40P01':
      return { status: 409, error: 'Conflict', message: CONFLICT };
  }
  return undefined;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const body = this.toBody(exception, req);
    if (body.statusCode >= 500) {
      // The stack goes to the server log only, never to the response.
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, req: Request): ErrorBody {
    const common = {
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      requestId: typeof req.headers['x-request-id'] === 'string' ? req.headers['x-request-id'] : null,
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const obj = typeof response === 'object' && response !== null ? (response as Record<string, unknown>) : {};
      const message = (obj.message as string | string[] | undefined) ?? exception.message;
      const error = (obj.error as string | undefined) ?? HttpStatus[status] ?? 'Error';
      return { statusCode: status, error: String(error), message, ...common };
    }

    if (isBodyParserError(exception) && exception.type === 'entity.too.large') {
      return { statusCode: 413, error: 'Payload Too Large', message: 'Request body is larger than 10kb', ...common };
    }
    if (isBodyParserError(exception) && exception.type === 'entity.parse.failed') {
      return { statusCode: 400, error: 'Bad Request', message: 'Request body is not valid JSON', ...common };
    }

    if (isDatabaseError(exception)) {
      const mapped = mapDatabaseError(exception);
      if (mapped) {
        return { statusCode: mapped.status, error: mapped.error, message: mapped.message, ...common };
      }
    }

    return { statusCode: 500, error: 'Internal Server Error', message: 'Something went wrong', ...common };
  }
}
'@
Record 'src\common\filters\all-exceptions.filter.ts' 'FIX' 'maps P2002, P2003, P2025, 23514 and friends'

Write-File 'src\common\filters\all-exceptions.filter.spec.ts' @'
import { AllExceptionsFilter } from './all-exceptions.filter';

const request = { originalUrl: '/api/orders', headers: { 'x-request-id': 'rid-1' } };

function run(err: unknown): { status: number; body: any } {
  const out: { status: number; body: any } = { status: 0, body: undefined };
  const res: any = {};
  res.status = (s: number) => { out.status = s; return res; };
  res.json = (b: unknown) => { out.body = b; return res; };
  const host: any = { switchToHttp: () => ({ getResponse: () => res, getRequest: () => request }) };
  new AllExceptionsFilter().catch(err, host);
  return out;
}

describe('AllExceptionsFilter: database errors', () => {
  it('P2002 unique violation is 409 in the envelope, with the request id', () => {
    const r = run({ code: 'P2002', meta: { target: ['email'] } });
    expect(r.status).toBe(409);
    expect(r.body.requestId).toBe('rid-1');
  });
  it('P2003 foreign key violation is 400', () => expect(run({ code: 'P2003' }).status).toBe(400));
  it('P2025 record not found is 404', () => expect(run({ code: 'P2025' }).status).toBe(404));
  it('SQLSTATE 23514 check violation is 422', () => expect(run({ code: '23514' }).status).toBe(422));
  it('a check violation reported through Prisma meta is 422', () =>
    expect(run({ code: 'P2010', meta: { code: '23514' } }).status).toBe(422));
  it('an unknown error is a generic 500 that reveals nothing', () => {
    const r = run(new Error('secret internals'));
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toContain('secret internals');
  });
});
'@
Record 'all-exceptions.filter.spec.ts' 'FIX' 'database mapping tests'

# ---------------------------------------------------------------- 12. Rollback demonstration
Step '12. Rollback demonstration file'
Write-File 'scripts\rollback-demo.sql' @'
-- A failed order line rolls the order header back. Run with scripts\rollback-demo.sql via psql.
BEGIN;
INSERT INTO orders (customer_id, restaurant_id, status, total_santim)
VALUES ('u-1', 1, 'PENDING', 45000);
-- Dish 9999 does not exist, so this line fails with SQLSTATE 23503.
INSERT INTO order_items (order_id, dish_id, quantity, unit_price_santim)
VALUES (currval(pg_get_serial_sequence('orders', 'id')), 9999, 1, 45000);
ROLLBACK;
'@
Record 'scripts\rollback-demo.sql' 'FIX' 'written'

# ---------------------------------------------------------------- 13. Matrix row that depends on the seed
Step '13. Matrix row that depends on the seed'
$mx = Join-Path $Root 'scripts\authz-matrix.sh'
if (Test-Path $mx) {
    $mxText = Get-Content $mx -Raw
    $mxNew = [regex]::Replace($mxText, 'GET(\s+)/orders/3(\s+)restaurant(\s+)404', 'GET${1}/orders/2${2}restaurant${3}404')
    if ($mxNew -ne $mxText) {
        Write-File 'scripts\authz-matrix.sh' $mxNew
        Record 'scripts\authz-matrix.sh' 'FIX' 'restaurant refusal now targets order 2 (restaurant 2), which Hanna cannot see'
    } else { Record 'scripts\authz-matrix.sh' 'PASS' 'no change needed' }
} else { Record 'scripts\authz-matrix.sh' 'FAIL' 'not found' }

# ---------------------------------------------------------------- 14. Migrations
Step '14. Migrations'
# nvm-windows v2 exposes npx as npx.exe; bare 'npx' resolves via PATH on both
# nvm-windows and the standard Node.js installer.
$r = Invoke-Native 'npx' @('prisma', 'validate')
if ($r.Code -eq 0) { Record 'prisma validate' 'PASS' 'schema is valid' }
else { Stop-Now ("prisma validate failed: {0}" -f (($r.Text -split "`n") | Select-Object -Last 6 | Out-String)) }

$migRoot = Join-Path $Root 'prisma\migrations'
$existing = @(Get-ChildItem $migRoot -Directory -ErrorAction SilentlyContinue)
if ($existing.Count -eq 0) {
    $ts1 = (Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss')
    $ts2 = (Get-Date).ToUniversalTime().AddSeconds(1).ToString('yyyyMMddHHmmss')
    # Generates the SQL from the schema without a shadow database, so no extra database role rights are needed.
    $initSql = & npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script 2>$null
    $initText = ($initSql | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $initText -notmatch 'CREATE TABLE') { Stop-Now 'could not generate the initial migration SQL' }
    Write-File "prisma\migrations\${ts1}_init\migration.sql" ($initText + "`r`n")
    Write-File 'prisma\migrations\migration_lock.toml' ("# Please do not edit this file manually`r`nprovider = `"postgresql`"`r`n")
    Write-File "prisma\migrations\${ts2}_business_rules\migration.sql" @'
-- Business rules the schema language cannot express. Violations raise SQLSTATE 23514.
ALTER TABLE users ADD CONSTRAINT users_email_lower CHECK (email = lower(email));
ALTER TABLE users ADD CONSTRAINT users_roles_nonempty CHECK (cardinality(roles) > 0);
ALTER TABLE dishes ADD CONSTRAINT dishes_name_length CHECK (char_length(name) BETWEEN 2 AND 80);
ALTER TABLE dishes ADD CONSTRAINT dishes_price_positive CHECK (price_santim >= 1);
ALTER TABLE orders ADD CONSTRAINT orders_status_known
  CHECK (status IN ('PENDING', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'));
ALTER TABLE orders ADD CONSTRAINT orders_total_nonnegative CHECK (total_santim >= 0);
ALTER TABLE order_items ADD CONSTRAINT order_items_quantity_positive CHECK (quantity >= 1);
ALTER TABLE order_items ADD CONSTRAINT order_items_price_positive CHECK (unit_price_santim >= 1);
'@
    Record 'Migration folders' 'FIX' 'created init and business_rules'
} else {
    Record 'Migration folders' 'PASS' ("{0} already present, not regenerated" -f $existing.Count)
}

$r = Invoke-Native 'npx' @('prisma', 'migrate', 'deploy')
if ($r.Code -eq 0) { Record 'prisma migrate deploy' 'PASS' 'applied to addis_eats' }
else { Stop-Now ("migrate deploy failed: {0}" -f (($r.Text -split "`n") | Select-Object -Last 8 | Out-String)) }

$r = Invoke-Native 'npx' @('prisma', 'generate')
if ($r.Code -eq 0) { Record 'prisma generate' 'PASS' 'client generated' }
else { Stop-Now ("prisma generate failed: {0}" -f (($r.Text -split "`n") | Select-Object -Last 6 | Out-String)) }

# ---------------------------------------------------------------- 15. Seed
Step '15. Seed'
$r = Invoke-Native 'npx' @('prisma', 'db', 'seed')
if ($r.Code -eq 0) { Record 'prisma db seed' 'PASS' 'restaurants, dishes, users and orders are in place' }
else { Stop-Now ("seed failed: {0}" -f (($r.Text -split "`n") | Select-Object -Last 8 | Out-String)) }

$r = Invoke-Native 'npx' @('prisma', 'db', 'seed')
if ($r.Code -eq 0) { Record 'seed runs twice' 'PASS' 'second run finished without error' }
else { Record 'seed runs twice' 'FAIL' 'the second seed run failed' }

# ---------------------------------------------------------------- 16. Database checks
Step '16. Database checks'
$env:PGPASSWORD = $dbPassword
$counts = foreach ($t in 'restaurants', 'dishes', 'users', 'orders', 'order_items') {
    $n = (& $psql.FullName -h localhost -U addis -d addis_eats -tAc "SELECT count(*) FROM $t" 2>$null | Out-String).Trim()
    "$t=$n"
}
Record 'Row counts' 'PASS' ($counts -join ', ')

$before = (& $psql.FullName -h localhost -U addis -d addis_eats -tAc 'SELECT count(*) FROM orders' 2>$null | Out-String).Trim()
$itemsBefore = (& $psql.FullName -h localhost -U addis -d addis_eats -tAc 'SELECT count(*) FROM order_items' 2>$null | Out-String).Trim()
& $psql.FullName -h localhost -U addis -d addis_eats -f (Join-Path $Root 'scripts\rollback-demo.sql') 2>$null | Out-Null
$after = (& $psql.FullName -h localhost -U addis -d addis_eats -tAc 'SELECT count(*) FROM orders' 2>$null | Out-String).Trim()
$itemsAfter = (& $psql.FullName -h localhost -U addis -d addis_eats -tAc 'SELECT count(*) FROM order_items' 2>$null | Out-String).Trim()
$env:PGPASSWORD = $null
if ($before -eq $after -and $itemsBefore -eq $itemsAfter) {
    Record 'Rollback leaves nothing' 'PASS' ("orders {0} -> {1}, order_items {2} -> {3}" -f $before, $after, $itemsBefore, $itemsAfter)
} else {
    Record 'Rollback leaves nothing' 'FAIL' ("orders {0} -> {1}, order_items {2} -> {3}" -f $before, $after, $itemsBefore, $itemsAfter)
}

# ---------------------------------------------------------------- 17. Build and unit tests
Step '17. Build and unit tests'
$r = Invoke-Native 'npm' @('run', 'build')
if ($r.Code -eq 0) { Record 'npm run build' 'PASS' 'no errors' }
else { Record 'npm run build' 'FAIL' (("first error lines: {0}" -f (($r.Text -split "`n") | Where-Object { $_ -match 'error TS' } | Select-Object -First 3 | Out-String))) }

$r = Invoke-Native 'npm' @('test', '--', '--silent')
$testLine = (($r.Text -split "`n") | Where-Object { $_ -match '^Tests:' } | Select-Object -Last 1)
if ($r.Code -eq 0) { Record 'npm test' 'PASS' ($testLine.Trim()) }
else { Record 'npm test' 'FAIL' ("{0}. Run npm test and send the first FAIL block." -f $testLine.Trim()) }

# ---------------------------------------------------------------- Summary
Show-Summary
$failCount = @($Results | Where-Object { $_.Status -eq 'FAIL' }).Count
if ($failCount -eq 0) {
    Write-Host 'Database layer is in place. Next: npm run db:reset before each full Postman or matrix run.' -ForegroundColor Green
} else {
    Write-Host 'Send me the FAIL rows. Re-running this script is safe.' -ForegroundColor Yellow
}