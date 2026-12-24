import { CardContainer } from '@/components/card-container';
import { EmptyCardType } from '@/components/empty/constant';
import { EmptyAppCard } from '@/components/empty/empty';
import ListFilterBar from '@/components/list-filter-bar';
import { RenameDialog } from '@/components/rename-dialog';
import { Button } from '@/components/ui/button';
import { RAGFlowPagination } from '@/components/ui/ragflow-pagination';
import { useFetchNextKnowledgeListByPage } from '@/hooks/use-knowledge-request';
import { useSystemRoleAccess } from '@/hooks/use-system-role-access';
import { Routes } from '@/routes';
import { useQueryClient } from '@tanstack/react-query';
import { pick } from 'lodash';
import { Plus } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';
import { DatasetCard } from './dataset-card';
import { DatasetCreatingDialog } from './dataset-creating-dialog';
import { useSaveKnowledge } from './hooks';
import styles from './index.module.less';
import { useRenameDataset } from './use-rename-dataset';
import { useSelectOwners } from './use-select-owners';

export default function Datasets() {
  const { t } = useTranslation();
  const { isAdminLike, loading: roleLoading } = useSystemRoleAccess();
  const {
    visible,
    hideModal,
    showModal,
    onCreateOk,
    loading: creatingLoading,
  } = useSaveKnowledge();

  const {
    kbs,
    total,
    pagination,
    setPagination,
    handleInputChange,
    searchString,
    filterValue,
    handleFilterSubmit,
  } = useFetchNextKnowledgeListByPage();

  const owners = useSelectOwners();

  const {
    datasetRenameLoading,
    initialDatasetName,
    onDatasetRenameOk,
    datasetRenameVisible,
    hideDatasetRenameModal,
    showDatasetRenameModal,
  } = useRenameDataset();

  const handlePageChange = useCallback(
    (page: number, pageSize?: number) => {
      setPagination({ page, pageSize });
    },
    [setPagination],
  );
  const [searchUrl, setSearchUrl] = useSearchParams();
  const isCreate = searchUrl.get('isCreate') === 'true';
  const queryClient = useQueryClient();
  useEffect(() => {
    if (isCreate) {
      queryClient.invalidateQueries({ queryKey: ['tenantInfo'] });
      showModal();
      searchUrl.delete('isCreate');
      setSearchUrl(searchUrl);
    }
  }, [isCreate, queryClient, showModal, searchUrl, setSearchUrl]);
  if (roleLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-12 text-sm text-text-secondary">
        正在校验访问权限…
      </div>
    );
  }

  if (!isAdminLike) {
    return <Navigate to={Routes.Root} replace />;
  }

  return (
    <>
      <section className="flex min-w-0 flex-1 flex-col gap-5">
        <ListFilterBar
          title="知识库管理"
          searchString={searchString}
          onSearchChange={handleInputChange}
          value={filterValue}
          filters={owners}
          onChange={handleFilterSubmit}
          className={`gov-surface rounded-2xl p-4 sm:p-5 ${styles.filterBar}`}
          icon="datasets"
        >
          <Button className="h-10 rounded-xl" onClick={showModal}>
            <Plus className="h-4 w-4" />
            {t('knowledgeList.createKnowledgeBase')}
          </Button>
        </ListFilterBar>
        {!kbs?.length ? (
          <div className="gov-surface flex min-h-80 flex-1 items-center justify-center rounded-2xl p-5 sm:p-10">
            <div className="w-full max-w-[480px]">
              <EmptyAppCard
                showIcon
                className="!w-full p-6 sm:p-10"
                isSearch={!!searchString}
                type={EmptyCardType.Dataset}
                onClick={() => showModal()}
              />
            </div>
          </div>
        ) : (
          <div className="gov-surface flex flex-1 flex-col rounded-2xl p-4 sm:p-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border-button pb-4">
              <h2 className="text-base font-bold">知识库清单</h2>
              <span className="text-sm text-text-secondary">
                共 {total} 个知识库
              </span>
            </div>
            <CardContainer
              className={`flex-1 gap-4 xl:!grid-cols-3 2xl:!grid-cols-3 ${styles.cards}`}
            >
              {kbs.map((dataset) => {
                return (
                  <DatasetCard
                    dataset={dataset}
                    key={dataset.id}
                    showDatasetRenameModal={showDatasetRenameModal}
                  ></DatasetCard>
                );
              })}
            </CardContainer>
            <div className="mt-6 border-t border-border-button pt-5">
              <RAGFlowPagination
                {...pick(pagination, 'current', 'pageSize')}
                total={total}
                onChange={handlePageChange}
              ></RAGFlowPagination>
            </div>
          </div>
        )}
        {visible && (
          <DatasetCreatingDialog
            hideModal={hideModal}
            onOk={onCreateOk}
            loading={creatingLoading}
          ></DatasetCreatingDialog>
        )}
        {datasetRenameVisible && (
          <RenameDialog
            hideModal={hideDatasetRenameModal}
            onOk={onDatasetRenameOk}
            initialName={initialDatasetName}
            loading={datasetRenameLoading}
          ></RenameDialog>
        )}
      </section>
    </>
  );
}
