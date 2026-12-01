import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("BundleLink_pkey", ["id"], { unique: true })
@Entity("BundleLink", { schema: "public" })
export class BundleLink {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("bigint", { name: "bundleId" })
  bundleId!: string;

  @Column("text", { name: "cloudId" })
  cloudId!: string;

  @Column("timestamp with time zone", { name: "createdAt" })
  createdAt!: Date;

  @Column("bigint", { name: "index" })
  index!: string;
}
