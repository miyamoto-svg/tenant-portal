import { z } from "zod";

// POST /api/session で送るもの。code は前後の空白を除いて1文字以上（長すぎるものは受け付けない）
export const LoginSchema = z.object({
  code: z.string().trim().min(1).max(100),
});

export type LoginInput = z.infer<typeof LoginSchema>;
