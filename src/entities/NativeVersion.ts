import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("NativeVersion_pkey", ["id"], { unique: true })
@Entity("NativeVersion", { schema: "public" })
export class NativeVersion {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "version" })
  version!: string;

  @Column("text", { name: "description", nullable: true })
  description!: string | null;

  @Column("bigint", { name: "appId" })
  appId!: string;

  @Column("timestamp with time zone", { name: "createAt" })
  createAt!: Date;

  @Column("text", { name: "password" })
  password!: string;
}
