'use client';

import { ButtonLoading } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import businessStatsService, {
  IBusinessCategory,
} from '@/services/business-stats-service';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

const CREATE_CHAT_FORM_ID = 'rs-create-chat-form';

export interface ICreateChatFormData {
  name: string;
  idCardNumber: string;
  businessType: string;
}

interface ICreateChatDialogProps {
  hideModal?: () => void;
  onOk?: (data: ICreateChatFormData) => Promise<any> | any;
  loading?: boolean;
  title?: ReactNode;
  initialName?: string;
  initialIdCard?: string;
  initialBusinessType?: string;
  nameLabel?: string;
  namePlaceholder?: string;
}

export function CreateChatDialog({
  hideModal,
  onOk,
  loading,
  title,
  initialName,
  initialIdCard,
  initialBusinessType,
  nameLabel,
  namePlaceholder,
}: ICreateChatDialogProps) {
  const { t } = useTranslation();
  const resolvedNameLabel = nameLabel ?? '姓名';
  const resolvedNamePlaceholder = namePlaceholder ?? '请输入姓名';

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<
    IBusinessCategory[]
  >({
    queryKey: ['businessCategories', 'enabled'],
    queryFn: () => businessStatsService.listCategories(false),
    staleTime: 30_000,
  });

  const FormSchema = z.object({
    name: z.string().min(1, { message: resolvedNamePlaceholder }).trim(),
    idCardNumber: z
      .string()
      .regex(/^\d{17}[\dXx]$/, {
        message: t('common.idCardFormatError') || '请输入有效的18位身份证号',
      })
      .trim(),
    businessType: z.string().min(1, { message: '请选择业务类型' }).trim(),
  });

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: initialName || '',
      idCardNumber: initialIdCard || '',
      businessType: initialBusinessType || '',
    },
  });

  useEffect(() => {
    if (initialName !== undefined) {
      form.setValue('name', initialName);
    }
    if (initialIdCard !== undefined) {
      form.setValue('idCardNumber', initialIdCard);
    }
    if (initialBusinessType !== undefined) {
      form.setValue('businessType', initialBusinessType);
    }
  }, [form, initialName, initialIdCard, initialBusinessType]);

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    await onOk?.(data);
  }

  return (
    <Dialog open onOpenChange={hideModal}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{title || t('chat.createChat')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
            id={CREATE_CHAT_FORM_ID}
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{resolvedNameLabel}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={resolvedNamePlaceholder}
                      {...field}
                      autoComplete="off"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="idCardNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('chat.idCardNumber') || '身份证号'}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={
                        t('common.idCardPlaceholder') || '请输入18位身份证号'
                      }
                      {...field}
                      autoComplete="off"
                      maxLength={18}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="businessType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>业务类型</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {categoriesLoading ? (
                        <div className="text-xs text-text-secondary py-2">
                          正在加载业务类型...
                        </div>
                      ) : categories.length === 0 ? (
                        <div className="text-xs text-state-error py-2">
                          暂无可用业务类型，请联系管理员在「业务统计」中配置
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {categories.map((cat) => {
                            const selected = field.value === cat.code;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => field.onChange(cat.code)}
                                title={cat.remark || cat.name}
                                className={cn(
                                  'px-3 py-1.5 rounded-lg text-sm border transition-all cursor-pointer',
                                  selected
                                    ? 'bg-sky-500 text-white border-sky-400 shadow-sm font-medium'
                                    : 'bg-bg-input text-text-secondary border-border-button hover:border-sky-400/60 hover:text-text-primary',
                                )}
                              >
                                {cat.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <DialogFooter>
          <ButtonLoading
            type="submit"
            form={CREATE_CHAT_FORM_ID}
            loading={loading}
          >
            {t('common.save')}
          </ButtonLoading>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
