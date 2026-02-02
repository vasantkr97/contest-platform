/*
  Warnings:

  - You are about to drop the column `question_test` on the `mcq_question` table. All the data in the column will be lost.
  - Added the required column `question_text` to the `mcq_question` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "mcq_question" DROP COLUMN "question_test",
ADD COLUMN     "question_text" TEXT NOT NULL;
