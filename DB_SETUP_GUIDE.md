# How to Change Database Connection

Since running the initialization script while the server is running can cause file locking errors on Windows ("EPERM"), the safest way to change your database connection is manually.

## Step 1: Stop the Server
In your terminal where `npm run dev` is running, press `Ctrl + C` (twice if needed) to stop the server.

## Step 2: Update Connection String (.env)
1. Open the `.env` file in the root of your project.
2. Update the `DATABASE_URL` with your new connection string.
   - **PostgreSQL**: `postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public`
   - **SQL Server**: `sqlserver://HOST:PORT;database=DATABASE;user=USER;password=PASSWORD;encrypt=true;trustServerCertificate=true`

## Step 3: Update Provider (If changing database type)
If you are switching databases (e.g., from SQL Server to PostgreSQL), open `prisma/schema.prisma` and update the provider:

```prisma
datasource db {
  provider = "postgresql" // or "sqlserver", "mysql", etc.
  url      = env("DATABASE_URL")
}
```

## Step 4: Sync Database
Run the following commands in your terminal:

```bash
# 1. Update the Prisma Client (fixes the code)
npx prisma generate

# 2. Update the Database Schema (creates tables)
npx prisma db push

# 3. (Optional) Seed the database with dummy data
npx tsx prisma/seed.ts
```

## Step 5: Restart Server
Start your application again:
```bash
npm run dev
```
