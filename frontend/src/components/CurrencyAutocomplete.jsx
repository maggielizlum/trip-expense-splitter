import { useEffect, useMemo, useState } from 'react';
import { Autocomplete, TextField } from '@mui/material';
import { loadCurrencies, sortCurrencies } from '../api/currencies';

function getOptionLabel(option) {
  if (!option) {
    return '';
  }
  if (typeof option === 'string') {
    return option;
  }
  return `${option.code} — ${option.name}`;
}

export default function CurrencyAutocomplete({
  value,
  onChange,
  label,
  preferredCode,
  required = false,
}) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    loadCurrencies()
      .then((currencies) => {
        if (active) {
          setOptions(currencies);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const sortedOptions = useMemo(
    () => sortCurrencies(options, preferredCode),
    [options, preferredCode],
  );

  const selected = sortedOptions.find((option) => option.code === value)
    ?? (value ? { code: value, name: value } : null);

  return (
    <Autocomplete
      options={sortedOptions}
      loading={loading}
      value={selected}
      onChange={(_event, option) => onChange(option?.code ?? '')}
      getOptionLabel={getOptionLabel}
      isOptionEqualToValue={(a, b) => a?.code === b?.code}
      filterOptions={(opts, { inputValue }) => {
        const query = inputValue.trim().toLowerCase();
        if (!query) {
          return opts;
        }
        return opts.filter(
          (option) => option.code.toLowerCase().includes(query)
            || option.name.toLowerCase().includes(query),
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          placeholder="Search e.g. CRC or Colón"
        />
      )}
    />
  );
}
