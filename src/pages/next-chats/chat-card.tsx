import { HomeCard } from '@/components/home-card';
import { MoreButton } from '@/components/more-button';
import { ChatHandoff } from '@/components/renshe/topics';
import { Badge } from '@/components/ui/badge';
import { IDialog } from '@/interfaces/database/chat';
import { useNavigate } from 'react-router';
import { ChatDropdown } from './chat-dropdown';
import { useRenameChat } from './hooks/use-rename-chat';

export type IProps = {
  data: IDialog;
  handoff?: ChatHandoff;
} & Pick<ReturnType<typeof useRenameChat>, 'showChatRenameModal'>;

export function ChatCard({ data, showChatRenameModal, handoff }: IProps) {
  const navigate = useNavigate();
  const businessLabel = data.business_type_name || data.business_type;

  return (
    <HomeCard
      data={{
        name: data.name,
        description: data.description,
        avatar: data.icon,
        update_time: data.update_time,
      }}
      sharedBadge={
        businessLabel ? (
          <Badge
            variant="secondary"
            className="shrink-0 border border-border-button bg-bg-input font-normal text-text-primary"
          >
            {businessLabel}
          </Badge>
        ) : undefined
      }
      moreDropdown={
        <ChatDropdown chat={data} showChatRenameModal={showChatRenameModal}>
          <MoreButton></MoreButton>
        </ChatDropdown>
      }
      onClick={() =>
        navigate(`/next-chat/${data.id}`, {
          state: handoff,
          replace: Boolean(handoff),
        })
      }
    />
  );
}
