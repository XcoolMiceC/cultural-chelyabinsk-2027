import {
  DateField,
  Datagrid,
  FunctionField,
  List,
  Show,
  SimpleList,
  SimpleShowLayout,
  TextField,
} from 'react-admin';
import { useMediaQuery, type Theme } from '@mui/material';
import { categoryNames } from '../dataProvider';
import { ModerationButtons, PlaceShowActions } from './PlaceActions';
import { PlaceCardBody } from './PlaceCard';

export const QueueList = () => {
  const isMobile = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'));

  return (
    <List
      sort={{ field: 'created_at', order: 'ASC' }}
      perPage={50}
      pagination={false}
      exporter={false}
      empty={false}
      title="Очередь на проверку"
    >
      {isMobile ? (
        <SimpleList
          primaryText={(record) => record.title}
          secondaryText={(record) =>
            `${record.address} · ${categoryNames[record.category] || record.category}`
          }
          tertiaryText={(record) => record.authorName || record.authorEmail || ''}
          linkType="show"
        />
      ) : (
        <Datagrid rowClick="show" bulkActionButtons={false}>
          <TextField source="title" label="Название" />
          <TextField source="address" label="Адрес" />
          <FunctionField
            label="Категория"
            sortable={false}
            render={(r: { category: string }) => categoryNames[r.category] || r.category}
          />
          <FunctionField
            label="Автор"
            sortable={false}
            render={(r: { authorName?: string; authorEmail?: string }) =>
              r.authorName ? `${r.authorName} (${r.authorEmail})` : r.authorEmail || '—'
            }
          />
          <DateField source="createdAt" label="Отправлена" showTime sortable={false} />
          <FunctionField label="Действия" sortable={false} render={() => <ModerationButtons />} />
        </Datagrid>
      )}
    </List>
  );
};

export const QueueShow = () => (
  <Show actions={<PlaceShowActions />} sx={{ '& .RaShow-card': { maxWidth: 1120, p: { xs: 2, sm: 3 } } }}>
    <SimpleShowLayout>
      <PlaceCardBody />
    </SimpleShowLayout>
  </Show>
);
