import { useFocusEffect } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

/**
 * Ejecuta una consulta cada vez que la pantalla recibe foco (p. ej. al volver de un formulario).
 * `query` debe ser estable: una función de módulo o memorizada con useCallback.
 */
export function useFocusQuery<T>(query: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      query(db)
        .then((result) => {
          if (!active) return;
          setData(result);
          setError(undefined);
        })
        .catch((cause: unknown) => {
          if (active) setError(cause instanceof Error ? cause : new Error(String(cause)));
        });
      return () => {
        active = false;
      };
    }, [db, query, version])
  );

  const reload = useCallback(() => setVersion((current) => current + 1), []);

  return { data, error, reload };
}
