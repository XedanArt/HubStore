/*
  Warnings:

  - You are about to drop the column `franchiseId` on the `ParkDevice` table. All the data in the column will be lost.
  - Added the required column `configId` to the `ParkDevice` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "ParkConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "franchiseId" INTEGER NOT NULL,
    CONSTRAINT "ParkConfig_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ParkDevice" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "brand" TEXT,
    "model" TEXT,
    "serialNumber" TEXT,
    "notes" TEXT,
    "x" INTEGER NOT NULL DEFAULT 0,
    "y" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "configId" INTEGER NOT NULL,
    CONSTRAINT "ParkDevice_configId_fkey" FOREIGN KEY ("configId") REFERENCES "ParkConfig" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ParkDevice" ("brand", "createdAt", "id", "label", "model", "notes", "serialNumber", "type", "x", "y") SELECT "brand", "createdAt", "id", "label", "model", "notes", "serialNumber", "type", "x", "y" FROM "ParkDevice";
DROP TABLE "ParkDevice";
ALTER TABLE "new_ParkDevice" RENAME TO "ParkDevice";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
