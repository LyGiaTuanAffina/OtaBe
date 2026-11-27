import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("TargetBundle_pkey", ["id"], { unique: true })
@Entity("TargetBundle", { schema: "public" })
export class TargetBundle {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("bigint", { name: "nativeVersionId" })
  nativeVersionId!: string;

  @Column("bigint", { name: "bundleId" })
  bundleId!: string;

  @Column("timestamp with time zone", { name: "createdAt" })
  createdAt!: Date;

  @Column("timestamp with time zone", { name: "updatedAt" })
  updatedAt!: Date;

  @Column("text", { name: "platform" })
  platform!: string;
}
