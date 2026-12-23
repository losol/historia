import * as migration_20251213_223630_initial from './20251213_223630_initial';
import * as migration_20251216_202151_mcp from './20251216_202151_mcp';
import * as migration_20251217_233706_contactinfos from './20251217_233706_contactinfos';
import * as migration_20260103_192818_nullables from './20260103_192818_nullables';
import * as migration_20260103_230557_carts from './20260103_230557_carts';
import * as migration_20260104_011858_transactiondata from './20260104_011858_transactiondata';
import * as migration_20260105_205907_cart_status from './20260105_205907_cart_status';
import * as migration_20260111_135638_taxexempt from './20260111_135638_taxexempt';
import * as migration_20260111_145904_show_image_products_block from './20260111_145904_show_image_products_block';
import * as migration_20260112_224002_imagesize from './20260112_224002_imagesize';
import * as migration_20260116_232350_image_updates from './20260116_232350_image_updates';
import * as migration_20260117_192436_site_roles from './20260117_192436_site_roles';
import * as migration_20260117_194401_remove_global_admin_user_roles from './20260117_194401_remove_global_admin_user_roles';
import * as migration_20260118_202627_user_data_policy from './20260118_202627_user_data_policy';
import * as migration_20260121_185111_remove_persons_name_required from './20260121_185111_remove_persons_name_required';
import * as migration_20260122_191632_cases from './20260122_191632_cases';
import * as migration_20260123_215608_quotes_and_sources from './20260123_215608_quotes_and_sources';
import * as migration_20260124_123434_terms from './20260124_123434_terms';
import * as migration_20260126_215642_media from './20260126_215642_media';
import * as migration_20260921_170757_import_export_schema from './20260921_170757_import_export_schema';
import * as migration_20260921_171254_localize_meta_image from './20260921_171254_localize_meta_image';
import * as migration_20260922_163328_payload_3_90 from './20260922_163328_payload_3_90';
import * as migration_20260927_132137_website_appearance from './20260927_132137_website_appearance';
import * as migration_20260927_181158_media_object_key from './20260927_181158_media_object_key';
import * as migration_20260927_194530_cart_amount from './20260927_194530_cart_amount';
import * as migration_20260927_201404_order_payment_reference from './20260927_201404_order_payment_reference';
import * as migration_20261010_205840_search_tenant from './20261010_205840_search_tenant';
import * as migration_20261021_213317_user_identities from './20261021_213317_user_identities';
import * as migration_20261022_203410_magazine_front from './20261022_203410_magazine_front';
import * as migration_20261023_180502_happening_external_event from './20261023_180502_happening_external_event';
import * as migration_20261027_185355_happenings_block from './20261027_185355_happenings_block';
import * as migration_20261031_195645_payload_3_91 from './20261031_195645_payload_3_91';
import * as migration_20261115_200537_poster_front from './20261115_200537_poster_front';
import * as migration_20261115_202548_courses_and_lessons from './20261115_202548_courses_and_lessons';
import * as migration_20261120_175713_courses_in_search from './20261120_175713_courses_in_search';
import * as migration_20261206_222258_payload_3_94 from './20261206_222258_payload_3_94';
import * as migration_20261209_222613_course_progress from './20261209_222613_course_progress';
import * as migration_20261211_180037_question_block from './20261211_180037_question_block';
import * as migration_20261216_185651_footer from './20261216_185651_footer';
import * as migration_20261223_131636_lesson_tests from './20261223_131636_lesson_tests';

export const migrations = [
  {
    up: migration_20251213_223630_initial.up,
    down: migration_20251213_223630_initial.down,
    name: '20251213_223630_initial',
  },
  {
    up: migration_20251216_202151_mcp.up,
    down: migration_20251216_202151_mcp.down,
    name: '20251216_202151_mcp',
  },
  {
    up: migration_20251217_233706_contactinfos.up,
    down: migration_20251217_233706_contactinfos.down,
    name: '20251217_233706_contactinfos',
  },
  {
    up: migration_20260103_192818_nullables.up,
    down: migration_20260103_192818_nullables.down,
    name: '20260103_192818_nullables',
  },
  {
    up: migration_20260103_230557_carts.up,
    down: migration_20260103_230557_carts.down,
    name: '20260103_230557_carts',
  },
  {
    up: migration_20260104_011858_transactiondata.up,
    down: migration_20260104_011858_transactiondata.down,
    name: '20260104_011858_transactiondata',
  },
  {
    up: migration_20260105_205907_cart_status.up,
    down: migration_20260105_205907_cart_status.down,
    name: '20260105_205907_cart_status',
  },
  {
    up: migration_20260111_135638_taxexempt.up,
    down: migration_20260111_135638_taxexempt.down,
    name: '20260111_135638_taxexempt',
  },
  {
    up: migration_20260111_145904_show_image_products_block.up,
    down: migration_20260111_145904_show_image_products_block.down,
    name: '20260111_145904_show_image_products_block',
  },
  {
    up: migration_20260112_224002_imagesize.up,
    down: migration_20260112_224002_imagesize.down,
    name: '20260112_224002_imagesize',
  },
  {
    up: migration_20260116_232350_image_updates.up,
    down: migration_20260116_232350_image_updates.down,
    name: '20260116_232350_image_updates',
  },
  {
    up: migration_20260117_192436_site_roles.up,
    down: migration_20260117_192436_site_roles.down,
    name: '20260117_192436_site_roles',
  },
  {
    up: migration_20260117_194401_remove_global_admin_user_roles.up,
    down: migration_20260117_194401_remove_global_admin_user_roles.down,
    name: '20260117_194401_remove_global_admin_user_roles',
  },
  {
    up: migration_20260118_202627_user_data_policy.up,
    down: migration_20260118_202627_user_data_policy.down,
    name: '20260118_202627_user_data_policy',
  },
  {
    up: migration_20260121_185111_remove_persons_name_required.up,
    down: migration_20260121_185111_remove_persons_name_required.down,
    name: '20260121_185111_remove_persons_name_required',
  },
  {
    up: migration_20260122_191632_cases.up,
    down: migration_20260122_191632_cases.down,
    name: '20260122_191632_cases',
  },
  {
    up: migration_20260123_215608_quotes_and_sources.up,
    down: migration_20260123_215608_quotes_and_sources.down,
    name: '20260123_215608_quotes_and_sources',
  },
  {
    up: migration_20260124_123434_terms.up,
    down: migration_20260124_123434_terms.down,
    name: '20260124_123434_terms',
  },
  {
    up: migration_20260126_215642_media.up,
    down: migration_20260126_215642_media.down,
    name: '20260126_215642_media',
  },
  {
    up: migration_20260921_170757_import_export_schema.up,
    down: migration_20260921_170757_import_export_schema.down,
    name: '20260921_170757_import_export_schema',
  },
  {
    up: migration_20260921_171254_localize_meta_image.up,
    down: migration_20260921_171254_localize_meta_image.down,
    name: '20260921_171254_localize_meta_image',
  },
  {
    up: migration_20260922_163328_payload_3_90.up,
    down: migration_20260922_163328_payload_3_90.down,
    name: '20260922_163328_payload_3_90',
  },
  {
    up: migration_20260927_132137_website_appearance.up,
    down: migration_20260927_132137_website_appearance.down,
    name: '20260927_132137_website_appearance',
  },
  {
    up: migration_20260927_181158_media_object_key.up,
    down: migration_20260927_181158_media_object_key.down,
    name: '20260927_181158_media_object_key',
  },
  {
    up: migration_20260927_194530_cart_amount.up,
    down: migration_20260927_194530_cart_amount.down,
    name: '20260927_194530_cart_amount',
  },
  {
    up: migration_20260927_201404_order_payment_reference.up,
    down: migration_20260927_201404_order_payment_reference.down,
    name: '20260927_201404_order_payment_reference',
  },
  {
    up: migration_20261010_205840_search_tenant.up,
    down: migration_20261010_205840_search_tenant.down,
    name: '20261010_205840_search_tenant',
  },
  {
    up: migration_20261021_213317_user_identities.up,
    down: migration_20261021_213317_user_identities.down,
    name: '20261021_213317_user_identities',
  },
  {
    up: migration_20261022_203410_magazine_front.up,
    down: migration_20261022_203410_magazine_front.down,
    name: '20261022_203410_magazine_front',
  },
  {
    up: migration_20261023_180502_happening_external_event.up,
    down: migration_20261023_180502_happening_external_event.down,
    name: '20261023_180502_happening_external_event',
  },
  {
    up: migration_20261027_185355_happenings_block.up,
    down: migration_20261027_185355_happenings_block.down,
    name: '20261027_185355_happenings_block',
  },
  {
    up: migration_20261031_195645_payload_3_91.up,
    down: migration_20261031_195645_payload_3_91.down,
    name: '20261031_195645_payload_3_91',
  },
  {
    up: migration_20261115_200537_poster_front.up,
    down: migration_20261115_200537_poster_front.down,
    name: '20261115_200537_poster_front',
  },
  {
    up: migration_20261115_202548_courses_and_lessons.up,
    down: migration_20261115_202548_courses_and_lessons.down,
    name: '20261115_202548_courses_and_lessons',
  },
  {
    up: migration_20261120_175713_courses_in_search.up,
    down: migration_20261120_175713_courses_in_search.down,
    name: '20261120_175713_courses_in_search',
  },
  {
    up: migration_20261206_222258_payload_3_94.up,
    down: migration_20261206_222258_payload_3_94.down,
    name: '20261206_222258_payload_3_94',
  },
  {
    up: migration_20261209_222613_course_progress.up,
    down: migration_20261209_222613_course_progress.down,
    name: '20261209_222613_course_progress',
  },
  {
    up: migration_20261211_180037_question_block.up,
    down: migration_20261211_180037_question_block.down,
    name: '20261211_180037_question_block',
  },
  {
    up: migration_20261216_185651_footer.up,
    down: migration_20261216_185651_footer.down,
    name: '20261216_185651_footer',
  },
  {
    up: migration_20261223_131636_lesson_tests.up,
    down: migration_20261223_131636_lesson_tests.down,
    name: '20261223_131636_lesson_tests'
  },
];
