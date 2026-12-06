import { Link, Text, Title2 } from '@fluentui/react-components';
import { Link as RouterLink } from 'react-router';

export function NotFoundPage() {
  return (
    <section>
      <Title2 as="h1">Nie ma takiej strony</Title2>
      <Text block>
        Sprawdź adres albo{' '}
        <Link as="span">
          <RouterLink to="/">wróć na stronę główną</RouterLink>
        </Link>
        .
      </Text>
    </section>
  );
}
