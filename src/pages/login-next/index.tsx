import { LargeTextToggle } from '@/components/renshe/accessibility';
import { BrandLogo } from '@/components/renshe/brand-logo';
import SvgIcon from '@/components/svg-icon';
import { Button, ButtonLoading } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAuth } from '@/hooks/auth-hooks';
import {
  useLogin,
  useLoginChannels,
  useLoginWithChannel,
  useRegister,
} from '@/hooks/use-login-request';
import { useSystemConfig } from '@/hooks/use-system-request';
import { cn } from '@/lib/utils';
import { rsaPsw } from '@/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import './index.less';

type LoginFormValues = {
  nickname?: string;
  system_role?: string;
  email: string;
  password: string;
  confirmPassword?: string;
};

const Login = () => {
  const [title, setTitle] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const navigate = useNavigate();
  const { login, loading: signLoading } = useLogin();
  const { register, loading: registerLoading } = useRegister();
  const { channels, loading: channelsLoading } = useLoginChannels();
  const { login: loginWithChannel, loading: loginWithChannelLoading } =
    useLoginWithChannel();
  const { t } = useTranslation('translation', { keyPrefix: 'login' });
  const { config } = useSystemConfig();
  const registerEnabled = config?.registerEnabled !== 0;
  const loading =
    signLoading ||
    registerLoading ||
    channelsLoading ||
    loginWithChannelLoading;

  const { isLogin } = useAuth();
  useEffect(() => {
    if (isLogin) {
      navigate('/');
    }
  }, [isLogin, navigate]);

  useEffect(() => {
    if (!registerEnabled) {
      setTitle('login');
    }
  }, [registerEnabled]);

  const FormSchema = z
    .object({
      nickname: z.string().optional(),
      system_role: z.string().optional(),
      email: z
        .string()
        .trim()
        .min(1, { message: t('emailPlaceholder') })
        .pipe(z.string().email({ message: t('emailInvalid') })),
      password: z.string().min(1, { message: t('passwordPlaceholder') }),
      confirmPassword: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (title === 'register' && !data.nickname) {
        ctx.addIssue({
          path: ['nickname'],
          message: t('nicknamePlaceholder'),
          code: z.ZodIssueCode.custom,
        });
      }

      if (title === 'register' && !data.system_role) {
        ctx.addIssue({
          path: ['system_role'],
          message: t('roleRequired'),
          code: z.ZodIssueCode.custom,
        });
      }

      if (title === 'register' && !data.confirmPassword) {
        ctx.addIssue({
          path: ['confirmPassword'],
          message: t('confirmPasswordRequired'),
          code: z.ZodIssueCode.custom,
        });
      }

      if (
        title === 'register' &&
        data.confirmPassword &&
        data.password !== data.confirmPassword
      ) {
        ctx.addIssue({
          path: ['confirmPassword'],
          message: t('confirmPasswordMismatch'),
          code: z.ZodIssueCode.custom,
        });
      }
    });
  const form = useForm<LoginFormValues>({
    defaultValues: {
      nickname: '',
      system_role: 'user',
      email: '',
      password: '',
      confirmPassword: '',
    },
    resolver: zodResolver(FormSchema),
  });

  const changeTitle = () => {
    if (loading || (title === 'login' && !registerEnabled)) {
      return;
    }
    form.clearErrors();
    setSubmitError('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setTitle((value) => (value === 'login' ? 'register' : 'login'));
  };

  const handleLoginWithChannel = async (channel: string) => {
    setSubmitError('');
    try {
      await loginWithChannel(channel);
    } catch {
      setSubmitError('第三方登录暂时无法使用，请稍后重试。');
    }
  };

  const onCheck = async (params: LoginFormValues) => {
    setSubmitError('');
    try {
      const rsaPassWord = rsaPsw(params.password) as string;
      if (title === 'login') {
        const code = await login({
          email: params.email.trim(),
          password: rsaPassWord,
        });
        if (code === 0) {
          navigate('/');
        } else {
          setSubmitError('登录未成功，请核对邮箱和密码后重试。');
        }
      } else {
        const code = await register({
          nickname: params.nickname || '',
          email: params.email,
          password: rsaPassWord,
          system_role: params.system_role,
        });
        if (code === 0) {
          setTitle('login');
          setShowPassword(false);
          form.resetField('password');
          form.resetField('confirmPassword');
        } else {
          setSubmitError('注册未成功，请检查填写内容或联系管理员。');
        }
      }
    } catch {
      setSubmitError('请求未能完成，请检查网络连接后重试。');
    }
  };

  return (
    <main className="gov-login gov-app flex min-h-full w-full flex-col lg:flex-row">
      <section className="gov-login-brand gov-blue-bg relative flex min-h-[12rem] flex-col justify-between overflow-hidden p-5 text-white sm:min-h-[17rem] sm:p-10 lg:w-5/12">
        <div className="gov-bg-layer" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1b68ba]/55 via-[#2979c2]/25 to-[#124f95]/60"
          aria-hidden="true"
        />
        <div className="relative z-10 flex items-center gap-3.5">
          <BrandLogo className="h-12 w-12 sm:h-20 sm:w-20" />
          <div>
            <div className="text-base font-bold tracking-wide sm:text-xl">
              人社智能问答系统
            </div>
            <p className="mt-0.5 text-xs text-[#dceeff] sm:mt-1 sm:text-sm">
              社区便民服务平台
            </p>
          </div>
        </div>
        <div className="relative z-10 my-auto py-4 sm:py-8 lg:py-16">
          <h1 className="text-2xl font-bold leading-snug tracking-wide sm:text-4xl">
            欢迎访问
            <br />
            人社智能问答系统
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#e4f2ff] sm:mt-4 sm:text-base">
            政策咨询 · 资料检索 · 智能问答
          </p>
        </div>
        <p className="relative z-10 text-xs leading-relaxed text-[#cfe7ff]">
          便捷获取政策信息，让社区服务更有温度
        </p>
      </section>

      <section className="gov-login-workspace flex flex-1 flex-col justify-between p-4 sm:p-10">
        <div className="flex justify-end">
          <LargeTextToggle />
        </div>
        <div className="gov-surface mx-auto my-4 w-full max-w-md rounded-2xl p-5 shadow-lg sm:my-7 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold sm:text-2xl">
              {title === 'login' ? '账号登录' : '注册新账号'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--gov-muted)]">
              {title === 'login'
                ? '使用注册邮箱登录，开始政策咨询并查看您的问答记录。'
                : '填写账号信息，注册后即可登录使用人社智能问答服务。'}
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onCheck)} aria-busy={loading}>
              <fieldset disabled={loading} className="space-y-5">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>{t('emailLabel')}</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder={t('emailPlaceholder')}
                          autoComplete="email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {title === 'register' && (
                  <>
                    <FormField
                      control={form.control}
                      name="nickname"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>{t('nicknameLabel')}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder={t('nicknamePlaceholder')}
                              autoComplete="nickname"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="system_role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>{t('roleLabel')}</FormLabel>
                          <FormControl>
                            <RadioGroup
                              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              {[
                                { value: 'user', label: t('userRole') },
                                { value: 'admin', label: t('adminRole') },
                              ].map((role) => (
                                <label
                                  key={role.value}
                                  htmlFor={`system-role-${role.value}`}
                                  className={cn(
                                    'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-sm transition-colors',
                                    field.value === role.value
                                      ? 'border-accent-primary bg-accent-primary/10'
                                      : 'border-border-button bg-bg-input',
                                  )}
                                >
                                  <RadioGroupItem
                                    value={role.value}
                                    id={`system-role-${role.value}`}
                                  />
                                  <span className="font-medium">
                                    {role.label}
                                  </span>
                                </label>
                              ))}
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>{t('passwordLabel')}</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <input
                            className="gov-login-password-input"
                            type={showPassword ? 'text' : 'password'}
                            placeholder={t('passwordPlaceholder')}
                            autoComplete={
                              title === 'login'
                                ? 'current-password'
                                : 'new-password'
                            }
                            {...field}
                          />
                        </FormControl>
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          className="gov-login-password-toggle"
                          aria-label={
                            showPassword ? '隐藏登录密码' : '显示登录密码'
                          }
                          aria-pressed={showPassword}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {title === 'register' && (
                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>
                          {t('confirmPasswordLabel')}
                        </FormLabel>
                        <div className="relative">
                          <FormControl>
                            <input
                              className="gov-login-password-input"
                              type={showConfirmPassword ? 'text' : 'password'}
                              placeholder={t('confirmPasswordPlaceholder')}
                              autoComplete="new-password"
                              {...field}
                            />
                          </FormControl>
                          <button
                            type="button"
                            onClick={() =>
                              setShowConfirmPassword((value) => !value)
                            }
                            className="gov-login-password-toggle"
                            aria-label={
                              showConfirmPassword
                                ? '隐藏确认密码'
                                : '显示确认密码'
                            }
                            aria-pressed={showConfirmPassword}
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <ButtonLoading
                  type="submit"
                  loading={loading}
                  className="w-full"
                >
                  {title === 'login' ? t('login') : t('continue')}
                </ButtonLoading>
              </fieldset>
            </form>
          </Form>

          {title === 'login' && channels && channels.length > 0 && (
            <div className="mt-6 border-t border-border-button pt-5">
              <p className="mb-3 text-center text-xs text-[var(--gov-muted)]">
                其他登录方式
              </p>
              <div className="grid gap-2">
                {channels.map((item) => (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-auto min-h-10 whitespace-normal rounded-xl py-2.5"
                    key={item.channel}
                    disabled={loading}
                    onClick={() => handleLoginWithChannel(item.channel)}
                  >
                    <SvgIcon name={item.icon || 'sso'} width={20} height={20} />
                    使用 {item.display_name} 登录
                  </Button>
                ))}
              </div>
            </div>
          )}

          {(title === 'register' || registerEnabled) && (
            <div className="mt-6 text-center text-sm text-[var(--gov-muted)]">
              {title === 'login' ? t('signInTip') : t('signUpTip')}
              <button
                type="button"
                onClick={changeTitle}
                disabled={loading}
                className="ml-1 rounded px-1 py-1 font-semibold text-accent-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {title === 'login' ? t('signUp') : t('login')}
              </button>
            </div>
          )}
        </div>
        <p className="text-center text-xs leading-relaxed text-[var(--gov-muted)]">
          登录后可查询政策、管理个人咨询记录
        </p>
      </section>
    </main>
  );
};

export default Login;
