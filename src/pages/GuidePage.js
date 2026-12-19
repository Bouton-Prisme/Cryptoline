const GUIDE_SECTIONS = [
  {
    title: "Premiere visite",
    items: [
      "Commence par le Dashboard pour voir les prix, les tendances et l'etat global du marche crypto.",
      "Choisis un actif comme BTC, ETH ou SOL dans le sélecteur pour ouvrir son détail, son graphique de prix et ses informations.",
      "Ajoute les actifs que tu suis souvent a la watchlist pour les retrouver plus vite.",
    ],
  },
  {
    title: "Connecter son portefeuille",
    items: [
      "Va dans Comptes pour connecter ton wallet, renseigner une adresse publique ou importer tes soldes.",
      "Une fois connecte, CryptoLine peut afficher certains soldes disponibles sur les reseaux supportes.",
      "Tu peux aussi ajouter manuellement des positions conservees ailleurs, par exemple sur un exchange.",
    ],
  },
  {
    title: "Comprendre les cartes",
    items: [
      "Le portefeuille occupe le centre du dashboard : valeur estimée, positions et répartition.",
      "La watchlist en haut ouvre le détail de chaque actif. Son étoile permet de l’ajouter ou de le retirer des favoris.",
      "Le graphique principal suit la valeur globale du portefeuille. Son historique commence sur cet appareil et se remplit pendant l’utilisation ; aucune valeur passée n’est inventée.",
      "La page Portefeuille permet de rechercher et trier les positions, puis d’accéder à leur gestion dans Comptes.",
      "Le contexte marché et deux actualités résument l’essentiel en bas de page. La page Marché donne accès aux détails et aux autres publications.",
    ],
  },
  {
    title: "Recevoir des alertes",
    items: [
      "Depuis Mes outils, le détail d’une crypto ou la page Alertes, ouvre Créer une alerte puis choisis l’actif et les conditions.",
      "Tu peux combiner plusieurs signaux, par exemple prix, volume ou baisse depuis le dernier plus haut.",
      "Retrouve les déclenchements dans Alertes. Tu peux créer une copie d’une règle avec de nouveaux seuils, puis supprimer l’ancienne si nécessaire.",
    ],
  },
  {
    title: "DCA",
    items: [
      "Le DCA sert a investir progressivement un montant fixe au lieu d'acheter en une seule fois.",
      "Dans Stratégies, retrouve tes plans et les ordres à signer, puis configure l’actif, le montant, la fréquence et la durée.",
      "Si tu executes un ordre, ton wallet te demandera toujours de confirmer avant toute transaction.",
    ],
  },
  {
    title: "Achat ponctuel et préférences",
    items: [
      "Achat ponctuel prépare une seule transaction, sans calendrier DCA. Vérifie le devis et l’actif reçu avant de confirmer dans ton wallet.",
      "Les achats sont limités aux paires et réseaux pris en charge. Pour BTC, le jeton reçu peut être WBTC ; cette différence est indiquée avant signature.",
      "Les préférences locales et les réglages avancés se trouvent dans Paramètres. Les comptes, wallets et soldes restent dans Comptes.",
    ],
  },
  {
    title: "Bonnes pratiques",
    items: [
      "Verifie toujours le reseau et le montant avant de signer une transaction dans ton wallet.",
      "Utilise les alertes comme aide a la decision, pas comme garantie de performance.",
      "Ne partage jamais ta phrase de recuperation, meme si une page ou un message te la demande.",
    ],
  },
];

const CHECKS = [
  { label: "1", value: "Choisir un actif" },
  { label: "2", value: "Connecter ou renseigner un wallet" },
  { label: "3", value: "Synchroniser ses positions" },
  { label: "4", value: "Creer une alerte simple" },
  { label: "5", value: "Lire les news et le contexte marche" },
  { label: "6", value: "Tester un plan DCA prudemment" },
];

export default function GuidePage() {
  return (
    <div className="guide-page">
      <section className="guide-header">
        <div>
          <p className="eyebrow">Mode d'emploi</p>
          <h2>Prendre en main CryptoLine</h2>
          <p>
            CryptoLine aide a suivre un portefeuille crypto, surveiller le marche,
            recevoir des alertes et preparer des achats progressifs. Cette page te
            guide sans jargon technique.
          </p>
        </div>
        <div className="guide-checks">
          {CHECKS.map((check) => (
            <div key={check.label} className="guide-check">
              <span>{check.label}</span>
              <strong>{check.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="guide-grid">
        {GUIDE_SECTIONS.map((section) => (
          <article key={section.title} className="card guide-card">
            <h3>{section.title}</h3>
            <div className="guide-steps">
              {section.items.map((item, index) => (
                <div key={item} className="guide-step">
                  <span>{index + 1}</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      <article className="card guide-warning">
        <div>
          <p className="eyebrow">Securite</p>
          <h3>A retenir</h3>
        </div>
        <p>
          CryptoLine ne doit jamais te demander ta seed phrase ou ta cle privee.
          Une transaction reelle passe toujours par une confirmation visible dans
          ton wallet. Si un montant, un reseau ou une adresse ne te semble pas clair,
          ne signe pas.
        </p>
      </article>
    </div>
  );
}
