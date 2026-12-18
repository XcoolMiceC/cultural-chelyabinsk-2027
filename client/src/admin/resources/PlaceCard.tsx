import { FunctionField, useRecordContext } from 'react-admin';
import { Box, Chip, Grid, Paper, Stack, Typography } from '@mui/material';
import { categoryNames, statusNames } from '../dataProvider';

const ImagePreview = ({ src, label }: { src?: string | null; label: string }) =>
  src ? (
    <Box>
      <Typography
        variant="caption"
        sx={{
          display: 'block',
          mb: 1,
          fontFamily: '"JetBrains Mono", monospace',
          color: 'text.secondary',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </Typography>
      <img
        src={String(src)}
        alt={label}
        style={{
          width: '100%',
          maxHeight: 340,
          borderRadius: 12,
          objectFit: 'cover',
          border: '1px solid #D9D6CE',
        }}
      />
    </Box>
  ) : (
    <Typography variant="body2" color="text.secondary">
      Фотография не приложена
    </Typography>
  );

export const PlaceCardBody = () => {
  const record = useRecordContext();
  if (!record) return null;
  const p = record as {
    title?: string;
    shortTitle?: string;
    address?: string;
    lat?: number;
    lon?: number;
    category?: string;
    status?: string;
    rejectReason?: string | null;
    authorName?: string;
    authorEmail?: string;
    descriptionToday?: string;
    descriptionHistory?: string;
    images?: { today?: string | null; history?: string | null };
    today?: { desc?: string };
    history?: { desc?: string };
  };

  const todayDesc = p.today?.desc || p.descriptionToday;
  const historyDesc = p.history?.desc || p.descriptionHistory;

  const statusColor =
    p.status === 'approved'
      ? 'success'
      : p.status === 'rejected'
        ? 'error'
        : 'warning';

  return (
    <FunctionField
      label=""
      render={() => (
        <Stack spacing={2.5} sx={{ width: '100%' }}>
          <Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
              <Chip label={categoryNames[p.category || ''] || p.category || '—'} size="small" />
              <Chip
                label={statusNames[p.status || ''] || p.status || '—'}
                color={statusColor}
                size="small"
              />
            </Stack>
            <Typography variant="h4" sx={{ color: '#031A29' }}>
              {p.title || '—'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {p.address || '—'} ·{' '}
              <span style={{ fontFamily: '"JetBrains Mono", monospace' }}>
                {p.lat !== undefined ? `${p.lat}, ${p.lon}` : '—'}
              </span>
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
              Автор: {p.authorName ? `${p.authorName} (${p.authorEmail})` : p.authorEmail || '—'}
              {p.shortTitle ? ` · Краткое название: ${p.shortTitle}` : ''}
            </Typography>
          </Box>

          {p.rejectReason && (
            <Paper
              variant="outlined"
              sx={{ p: 2, borderRadius: 3, bgcolor: '#FDF2F0', borderColor: '#E5B4AA' }}
            >
              <Typography variant="caption" fontWeight={700} color="error">
                ПРИЧИНА ОТКЛОНЕНИЯ
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
                {p.rejectReason}
              </Typography>
            </Paper>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, height: '100%', bgcolor: '#F7FBF9' }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontFamily: '"JetBrains Mono", monospace',
                    color: '#2F8F6F',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                  }}
                >
                  СЕГОДНЯ · 2027
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 1, mb: 2, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.6 }}
                >
                  {todayDesc || 'Описание отсутствует'}
                </Typography>
                <ImagePreview src={p.images?.today} label="Фотография 2027" />
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, height: '100%', bgcolor: '#FAF6EE' }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontFamily: '"JetBrains Mono", monospace',
                    color: '#B54A35',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                  }}
                >
                  АРХИВ · ЧТО БЫЛО РАНЬШЕ
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 1, mb: 2, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.6 }}
                >
                  {historyDesc || 'Историческое описание отсутствует'}
                </Typography>
                <ImagePreview src={p.images?.history} label="Архивная фотография" />
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      )}
    />
  );
};
