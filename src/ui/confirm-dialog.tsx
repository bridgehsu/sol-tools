"use client";

import type { ReactNode } from "react";
import { defineMessages, useT } from "../i18n";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../shadcn/alert-dialog";
import { buttonVariants } from "../shadcn/button";

const messages = defineMessages({
  en: { cancel: "Cancel", confirm: "Confirm" },
  zh: { cancel: "取消", confirm: "确认" },
});

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  confirmText?: string;
  /** 不可撤销的操作用红色确认按钮 */
  destructive?: boolean;
  onConfirm: () => void;
};

/** 受控的二次确认弹窗，用于不可撤销或影响较大的操作 */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  destructive,
  onConfirm,
}: ConfirmDialogProps) => {
  const t = useT(messages);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md rounded-lg bg-card text-card-foreground">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className={destructive ? buttonVariants({ variant: "destructive" }) : undefined}
            onClick={onConfirm}
          >
            {confirmText ?? t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
