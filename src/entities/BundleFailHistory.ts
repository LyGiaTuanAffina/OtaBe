import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("BundleHistory_pkey", ["id"], { unique: true })
@Entity("BundleFailHistory", { schema: "public" })
export class BundleFailHistory {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "reason" })
  reason!: string;

  @Column("text", { name: "bundleStatus" })
  bundleStatus!: string;

  @Column("text", { name: "branch" })
  branch!: string;

  @Column("bigint", { name: "nativeVersionId" })
  nativeVersionId!: string;

  @Column("text", { name: "commit", nullable: true })
  commit!: string | null;

  @Column("text", { name: "bundleVersion" })
  bundleVersion!: string;

  @Column("timestamp with time zone", { name: "createdAt" })
  createdAt!: Date;

  @Column("text", { name: "platform" })
  platform!: string;
}
