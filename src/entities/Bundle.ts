import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("Bundle_pkey", ["id"], { unique: true })
@Entity("Bundle", { schema: "public" })
export class Bundle {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "version" })
  version!: string;

  @Column("bigint", { name: "nativeVersionId" })
  nativeVersionId!: string;

  @Column("text", { name: "branch" })
  branch!: string;

  @Column("text", { name: "commit" })
  commit!: string;

  @Column("timestamp with time zone", { name: "createdAt" })
  createdAt!: Date;

  @Column("text", { name: "platform", default: () => "''" })
  platform!: string;
}
