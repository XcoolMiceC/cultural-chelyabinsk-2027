import { useState } from 'react';
import {
  DateField,
  Datagrid,
  Edit,
  FunctionField,
  List,
  SelectInput,
  SimpleForm,
  SimpleList,
  TextField,
  TextInput,
  required,
  useNotify,
  useRecordContext,
} from 'react-admin';
import { Button, Chip, useMediaQuery, type Theme } from '@mui/material';
import { ShieldOff } from 'lucide-react';
import { api } from '../../api';

const roleNames: Record<string, string> = {
  user: 'Пользователь',
  moderator: 'Модератор',
  admin: 'Администратор',
};

const roleChoices = Object.entries(roleNames).map(([id, name]) => ({ id, name }));

function RoleChip({ role }: { role?: string }) {
  const color =
    role === 'admin' ? 'primary' : role === 'moderator' ? 'secondary' : 'default';
  return (
    <Chip
      label={roleNames[role || ''] || role || '—'}
      color={color}
      size="small"
      variant={role === 'user' ? 'outlined' : 'filled'}
    />
  );
}

function RevokeSessionsButton() {
  const record = useRecordContext();
  const notify = useNotify();
  const [busy, setBusy] = useState(false);

  if (!record) return null;

  const handleRevoke = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setBusy(true);
    const res = await api.admin.revokeUserSessions(record.id);
    setBusy(false);
    if (res.ok) {
      notify(`Отозвано JWT-сессий: ${res.data.revoked}`, { type: 'success' });
    } else {
      notify('Не удалось сбросить сессии', { type: 'error' });
    }
  };

  return (
    <Button
      size="small"
      variant="outlined"
      color="warning"
      disabled={busy}
      startIcon={<ShieldOff size={14} />}
      onClick={handleRevoke}
      sx={{ whiteSpace: 'nowrap' }}
    >
      Сбросить JWT
    </Button>
  );
}

const userFilters = [
  <TextInput key="search" source="search" label="Поиск" alwaysOn placeholder="Имя или email" />,
  <SelectInput
    key="role"
    source="role"
    label="Роль"
    choices={roleChoices}
    alwaysOn
    emptyText="Все роли"
  />,
];

export const UserList = () => {
  const isMobile = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'));

  return (
    <List
      filters={userFilters}
      sort={{ field: 'created_at', order: 'DESC' }}
      perPage={25}
      exporter={false}
    >
      {isMobile ? (
        <SimpleList
          primaryText={(record) => record.name}
          secondaryText={(record) => record.email}
          tertiaryText={(record) => roleNames[record.role] || record.role}
          linkType="edit"
        />
      ) : (
        <Datagrid rowClick="edit" bulkActionButtons={false}>
          <TextField source="id" label="ID" />
          <TextField source="name" label="Имя" />
          <TextField source="email" label="Email" />
          <FunctionField
            label="Роль"
            sortable={false}
            render={(r: { role?: string }) => <RoleChip role={r.role} />}
          />
          <DateField source="created_at" label="Регистрация" showTime />
          <FunctionField
            label="Сессии"
            sortable={false}
            render={() => <RevokeSessionsButton />}
          />
        </Datagrid>
      )}
    </List>
  );
};

export const UserEdit = () => (
  <Edit redirect="list">
    <SimpleForm warnWhenUnsavedChanges>
      <TextInput source="name" label="Имя" validate={required()} fullWidth />
      <TextInput source="email" label="Email" type="email" validate={required()} fullWidth />
      <SelectInput source="role" label="Роль" choices={roleChoices} validate={required()} />
    </SimpleForm>
  </Edit>
);
