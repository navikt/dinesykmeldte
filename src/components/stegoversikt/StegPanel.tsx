import { BodyLong, Heading, List, VStack } from "@navikt/ds-react";
import HvorforVerdtDet from "./HvorforVerdtDet";
import type { StegoversiktFane } from "./stegoversiktTelemetry";

export interface Steg {
  readonly fane: StegoversiktFane;
  readonly tittel: string;
  readonly tidspunkt: string;
  readonly overskrift: string;
  readonly innhold: readonly StegInnhold[];
  readonly hvorfor: string;
}

type StegInnhold =
  | { readonly type: "avsnitt"; readonly tekst: string }
  | { readonly type: "liste"; readonly punkter: readonly string[] };

function StegPanel({ steg }: { readonly steg: Steg }) {
  return (
    <VStack gap="space-16" paddingBlock="space-16 space-0">
      <Heading level="3" size="small">
        {steg.overskrift}
      </Heading>
      {steg.innhold.map((blokk) => {
        const key =
          blokk.type === "avsnitt" ? blokk.tekst : blokk.punkter.join(" ");

        return blokk.type === "avsnitt" ? (
          <BodyLong key={key}>{blokk.tekst}</BodyLong>
        ) : (
          <List key={key} as="ul">
            {blokk.punkter.map((punkt) => (
              <List.Item key={punkt}>{punkt}</List.Item>
            ))}
          </List>
        );
      })}
      <HvorforVerdtDet>{steg.hvorfor}</HvorforVerdtDet>
    </VStack>
  );
}

export default StegPanel;
