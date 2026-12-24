import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PropsWithChildren } from 'react';

export const UserSettingHeader = ({
  name,
  description,
}: {
  name: string;
  description?: string;
}) => {
  return (
    <>
      <header className="flex flex-col gap-1.5 justify-between items-start p-0">
        <h2 className="text-xl font-bold text-text-primary">{name}</h2>
        {description && (
          <div className="text-sm text-text-secondary ">{description}</div>
        )}
      </header>
    </>
  );
};

export function Title({ children }: PropsWithChildren) {
  return <span className="font-bold text-xl">{children}</span>;
}

type ProfileSettingWrapperCardProps = {
  header: React.ReactNode;
} & PropsWithChildren;

export function ProfileSettingWrapperCard({
  header,
  children,
}: ProfileSettingWrapperCardProps) {
  return (
    <Card className="relative w-full min-w-0 rounded-2xl border-0 bg-transparent shadow-none">
      <CardHeader className="border-b border-border-button p-5 sm:p-6">
        {header}
      </CardHeader>
      <CardContent className="p-4 sm:p-6">{children}</CardContent>
    </Card>
  );
}
