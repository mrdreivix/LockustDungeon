import {
  canCraft,
  checkIngredients,
  recipesAt,
  type CraftingStation,
  type Pantry,
  type Recipe,
} from '../../domain/crafting';
import { pl } from '../../i18n/pl';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import styles from './CraftingSheet.module.css';
import { RecipeIcon } from './RecipeIcon';

interface CraftingSheetProps {
  /** The open station, or `null` when the sheet is closed. */
  readonly station: CraftingStation | null;
  readonly pantry: Pantry;
  readonly onClose: () => void;
}

/** The recipe book of one station: what can be made, what it does and what it takes. */
export function CraftingSheet({ station, pantry, onClose }: CraftingSheetProps) {
  const copy = station ? pl.crafting.stations[station] : null;
  return (
    <Sheet
      open={station !== null}
      onClose={onClose}
      title={copy?.title ?? ''}
      description={copy?.description}
      closeLabel={pl.common.close}
    >
      {station && (
        <>
          <p className={styles.note}>
            <LineIcon name="hammer" size={20} />
            {pl.crafting.note}
          </p>
          <ul className={styles.recipes}>
            {recipesAt(station).map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                pantry={pantry}
                craftLabel={pl.crafting.stations[station].craft}
              />
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

interface RecipeCardProps {
  readonly recipe: Recipe;
  readonly pantry: Pantry;
  readonly craftLabel: string;
}

function RecipeCard({ recipe, pantry, craftLabel }: RecipeCardProps) {
  const { name, effect } = pl.crafting.recipes[recipe.id];
  return (
    <li className={styles.recipe}>
      <RecipeIcon recipe={recipe.id} size={52} />
      <div>
        <h3 className={styles.name}>{name}</h3>
        <p className={styles.effect}>{effect}</p>
        <div className={styles.footer}>
          <ul className={styles.ingredients} aria-label={pl.crafting.ingredientsLabel}>
            {checkIngredients(recipe, pantry).map(({ ingredient, amount, owned }) => (
              <li
                key={ingredient}
                className={cx(styles.ingredient, owned < amount && styles.missing)}
              >
                {pl.crafting.ingredients[ingredient]}
                <span className={styles.count} aria-hidden="true">
                  {owned}/{amount}
                </span>
                <span className="sr-only">{pl.crafting.owned(owned, amount)}</span>
              </li>
            ))}
          </ul>
          <Button variant="primary" className={styles.craft} disabled={!canCraft(recipe, pantry)}>
            {craftLabel}
          </Button>
        </div>
      </div>
    </li>
  );
}
